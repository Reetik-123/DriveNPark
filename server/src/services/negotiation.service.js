import mongoose from 'mongoose';
import Negotiation from '../models/Negotiation.js';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { checkAvailability } from './booking.service.js';
import { createAndSendNotification } from './notification.service.js';

const DEFAULT_EXPIRY_HOURS = 24;

/**
 * Helper to get expiry duration in milliseconds
 */
const getExpiryDurationMs = () => {
  const hours = parseInt(process.env.NEGOTIATION_EXPIRY_HOURS, 10) || DEFAULT_EXPIRY_HOURS;
  return hours * 60 * 60 * 1000;
};

/**
 * Create a new price offer from a Finder
 */
export const createOffer = async ({
  finderId,
  listingId,
  proposedHourlyRate,
  startTime,
  endTime,
  spotsRequested = 1,
  message = '',
}) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const rate = Number(proposedHourlyRate);
  const spots = Number(spotsRequested);

  // 1. Fetch listing
  const listing = await ParkingListing.findById(listingId);
  if (!listing) {
    const error = new Error('Parking listing not found.');
    error.statusCode = 404;
    throw error;
  }

  // 2. Enforce APPROVED listing status
  if (listing.status !== 'APPROVED') {
    const error = new Error('Offers can only be submitted for approved parking listings.');
    error.statusCode = 400;
    throw error;
  }

  // 3. Prevent provider from negotiating their own listing
  if (listing.provider.toString() === finderId.toString()) {
    const error = new Error('You cannot make a price offer on your own parking listing.');
    error.statusCode = 400;
    throw error;
  }

  // 4. Verify provider profile is VERIFIED
  const providerProfile = await ProviderProfile.findOne({ user: listing.provider });
  if (!providerProfile || providerProfile.verificationStatus !== 'VERIFIED') {
    const error = new Error('This parking listing belongs to a provider whose profile is not verified yet.');
    error.statusCode = 400;
    throw error;
  }

  // 5. Initial capacity check for the requested period
  const { isAvailable, availableSpots } = await checkAvailability(
    listing._id,
    start,
    end,
    spots
  );
  if (!isAvailable) {
    const error = new Error(
      `Requested spots (${spots}) exceed available capacity (${availableSpots} spot(s) remaining for this interval).`
    );
    error.statusCode = 409;
    throw error;
  }

  // 6. Set expiry timestamp
  const expiresAt = new Date(Date.now() + getExpiryDurationMs());

  // 7. Create negotiation
  const negotiation = new Negotiation({
    listing: listing._id,
    finder: finderId,
    provider: listing.provider,
    originalHourlyRate: listing.hourlyRate,
    proposedHourlyRate: rate,
    currency: listing.currency || 'INR',
    startTime: start,
    endTime: end,
    spotsRequested: spots,
    status: 'PENDING',
    expiresAt,
    history: [
      {
        actingUser: finderId,
        role: 'FINDER',
        action: 'OFFER',
        amount: rate,
        message: message ? message.trim() : '',
        timestamp: new Date(),
      },
    ],
  });

  await negotiation.save();

  // Realtime notification to provider on new offer
  try {
    await createAndSendNotification({
      recipient: negotiation.provider,
      type: 'NEGOTIATION_OFFER',
      title: 'New Price Offer Received',
      message: `A driver proposed ₹${rate}/hr (listing rate: ₹${listing.hourlyRate}/hr) for "${listing.title}".`,
      data: {
        negotiationId: negotiation._id,
        listingTitle: listing.title,
        proposedHourlyRate: rate,
        originalHourlyRate: listing.hourlyRate,
      },
      relatedNegotiation: negotiation._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [Notification] Non-fatal offer notification error:', notifErr.message);
  }

  return negotiation;
};

/**
 * Retrieve negotiation by ID with ownership verification and dynamic expiry check
 */
export const getNegotiationById = async (negotiationId, userId, userRole = null) => {
  if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
    const error = new Error('Invalid negotiation ID format.');
    error.statusCode = 400;
    throw error;
  }

  const negotiation = await Negotiation.findById(negotiationId)
    .populate('listing', 'title address city postalCode hourlyRate availableSpots totalSpots photos status')
    .populate('finder', 'name email')
    .populate('provider', 'name email');

  if (!negotiation) {
    const error = new Error('Price negotiation not found.');
    error.statusCode = 404;
    throw error;
  }

  // Ownership verification
  const isFinder = negotiation.finder._id.toString() === userId.toString();
  const isProvider = negotiation.provider._id.toString() === userId.toString();
  const isAdmin = userRole === 'ADMIN';

  if (!isFinder && !isProvider && !isAdmin) {
    const error = new Error('Access denied: You are not authorized to view this negotiation.');
    error.statusCode = 403;
    throw error;
  }

  // Dynamic expiry check
  await negotiation.checkAndApplyExpiry();

  return negotiation;
};

/**
 * Get Finder's own negotiations
 */
export const getFinderNegotiations = async (finderId, query = {}) => {
  const filter = { finder: finderId };
  if (query.status) {
    filter.status = query.status;
  }

  const negotiations = await Negotiation.find(filter)
    .populate('listing', 'title address city hourlyRate photos status')
    .populate('provider', 'name email')
    .sort({ createdAt: -1 });

  // Apply dynamic expiry checks
  const updatedNegotiations = await Promise.all(
    negotiations.map(async (neg) => {
      await neg.checkAndApplyExpiry();
      return neg;
    })
  );

  return updatedNegotiations;
};

/**
 * Get Provider's incoming negotiations for their listings
 */
export const getProviderNegotiations = async (providerId, query = {}) => {
  const filter = { provider: providerId };
  if (query.status) {
    filter.status = query.status;
  }

  const negotiations = await Negotiation.find(filter)
    .populate('listing', 'title address city hourlyRate photos status')
    .populate('finder', 'name email')
    .sort({ createdAt: -1 });

  // Apply dynamic expiry checks
  const updatedNegotiations = await Promise.all(
    negotiations.map(async (neg) => {
      await neg.checkAndApplyExpiry();
      return neg;
    })
  );

  return updatedNegotiations;
};

/**
 * Accept a negotiation (Provider accepts Finder's offer, or Finder accepts Provider's counteroffer)
 */
export const acceptNegotiation = async ({ negotiationId, userId, userRole, message = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
    const error = new Error('Invalid negotiation ID format.');
    error.statusCode = 400;
    throw error;
  }

  // 1. Fetch existing negotiation
  const neg = await Negotiation.findById(negotiationId);
  if (!neg) {
    const error = new Error('Price negotiation not found.');
    error.statusCode = 404;
    throw error;
  }

  // 2. Verify authorization & current expected status
  let expectedStatus;
  let actingRole;

  if (neg.provider.toString() === userId.toString()) {
    expectedStatus = 'PENDING';
    actingRole = 'PROVIDER';
  } else if (neg.finder.toString() === userId.toString()) {
    expectedStatus = 'COUNTERED';
    actingRole = 'FINDER';
  } else {
    const error = new Error('Access denied: You are not a party to this negotiation.');
    error.statusCode = 403;
    throw error;
  }

  // 3. Expiry check
  if (neg.isExpired()) {
    neg.status = 'EXPIRED';
    await neg.save();
    const error = new Error('This price offer has expired and can no longer be accepted.');
    error.statusCode = 400;
    throw error;
  }

  // 4. State validation
  if (neg.status === 'ACCEPTED') {
    const error = new Error('This offer has already been accepted.');
    error.statusCode = 400;
    throw error;
  }

  if (neg.status !== expectedStatus) {
    const error = new Error(
      `Cannot accept offer in '${neg.status}' status. Expected status: '${expectedStatus}'.`
    );
    error.statusCode = 400;
    throw error;
  }

  // 5. Atomic state transition using findOneAndUpdate to eliminate race conditions
  const historyEntry = {
    actingUser: userId,
    role: actingRole,
    action: 'ACCEPT',
    amount: neg.proposedHourlyRate,
    message: message ? message.trim() : '',
    timestamp: new Date(),
  };

  const updated = await Negotiation.findOneAndUpdate(
    {
      _id: negotiationId,
      status: expectedStatus,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        status: 'ACCEPTED',
        agreedHourlyRate: neg.proposedHourlyRate,
      },
      $push: { history: historyEntry },
    },
    { new: true }
  );

  if (!updated) {
    const error = new Error(
      'Unable to accept offer. The offer may have been accepted, modified, or expired by a concurrent request.'
    );
    error.statusCode = 409;
    throw error;
  }

  // Realtime notification to other party on acceptance
  try {
    const isProviderAccepting = actingRole === 'PROVIDER';
    const targetRecipient = isProviderAccepting ? updated.finder : updated.provider;
    const title = isProviderAccepting ? 'Price Offer Accepted!' : 'Counteroffer Accepted!';
    const notifMessage = isProviderAccepting
      ? `The host accepted your price offer of ₹${updated.agreedHourlyRate}/hr! You can now book at this rate.`
      : `The driver accepted your counteroffer of ₹${updated.agreedHourlyRate}/hr.`;

    await createAndSendNotification({
      recipient: targetRecipient,
      type: 'NEGOTIATION_ACCEPTED',
      title,
      message: notifMessage,
      data: {
        negotiationId: updated._id,
        agreedHourlyRate: updated.agreedHourlyRate,
      },
      relatedNegotiation: updated._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [Notification] Non-fatal accept notification error:', notifErr.message);
  }

  return updated;
};

/**
 * Provider submits a counteroffer with a new proposed price
 */
export const counterOffer = async ({
  negotiationId,
  providerId,
  counterHourlyRate,
  message = '',
}) => {
  if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
    const error = new Error('Invalid negotiation ID format.');
    error.statusCode = 400;
    throw error;
  }

  const rate = Number(counterHourlyRate);
  if (isNaN(rate) || rate <= 0) {
    const error = new Error('Counteroffer hourly rate must be a valid positive number.');
    error.statusCode = 400;
    throw error;
  }

  // 1. Fetch negotiation
  const neg = await Negotiation.findById(negotiationId);
  if (!neg) {
    const error = new Error('Price negotiation not found.');
    error.statusCode = 404;
    throw error;
  }

  // 2. Ownership
  if (neg.provider.toString() !== providerId.toString()) {
    const error = new Error('Access denied: Only the listing owner can submit a counteroffer.');
    error.statusCode = 403;
    throw error;
  }

  // 3. Expiry check
  if (neg.isExpired()) {
    neg.status = 'EXPIRED';
    await neg.save();
    const error = new Error('This price offer has expired and cannot be countered.');
    error.statusCode = 400;
    throw error;
  }

  // 4. Status check: can only counter PENDING offers
  if (neg.status !== 'PENDING') {
    const error = new Error(`Cannot submit counteroffer when status is '${neg.status}'.`);
    error.statusCode = 400;
    throw error;
  }

  // 5. New expiry reset (+24 hours from counter)
  const newExpiresAt = new Date(Date.now() + getExpiryDurationMs());

  // 6. Atomic transition to COUNTERED
  const historyEntry = {
    actingUser: providerId,
    role: 'PROVIDER',
    action: 'COUNTER',
    amount: rate,
    message: message ? message.trim() : '',
    timestamp: new Date(),
  };

  const updated = await Negotiation.findOneAndUpdate(
    {
      _id: negotiationId,
      status: 'PENDING',
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        status: 'COUNTERED',
        proposedHourlyRate: rate,
        expiresAt: newExpiresAt,
      },
      $push: { history: historyEntry },
    },
    { new: true }
  );

  if (!updated) {
    const error = new Error(
      'Unable to submit counteroffer. The offer may have been accepted, withdrawn, or expired concurrently.'
    );
    error.statusCode = 409;
    throw error;
  }

  // Realtime notification to finder on counteroffer
  try {
    await createAndSendNotification({
      recipient: updated.finder,
      type: 'NEGOTIATION_COUNTER',
      title: 'Counteroffer Received',
      message: `The host proposed a counteroffer of ₹${rate}/hr.${message ? ` Note: "${message.trim()}"` : ''}`,
      data: {
        negotiationId: updated._id,
        proposedHourlyRate: rate,
        message: message ? message.trim() : '',
      },
      relatedNegotiation: updated._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [Notification] Non-fatal counter notification error:', notifErr.message);
  }

  return updated;
};

/**
 * Reject a negotiation
 */
export const rejectNegotiation = async ({ negotiationId, userId, userRole, reason = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
    const error = new Error('Invalid negotiation ID format.');
    error.statusCode = 400;
    throw error;
  }

  const neg = await Negotiation.findById(negotiationId);
  if (!neg) {
    const error = new Error('Price negotiation not found.');
    error.statusCode = 404;
    throw error;
  }

  const isFinder = neg.finder.toString() === userId.toString();
  const isProvider = neg.provider.toString() === userId.toString();

  if (!isFinder && !isProvider) {
    const error = new Error('Access denied: You are not authorized to reject this negotiation.');
    error.statusCode = 403;
    throw error;
  }

  // Terminal state check
  if (['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'].includes(neg.status)) {
    const error = new Error(`Cannot reject negotiation in '${neg.status}' status.`);
    error.statusCode = 400;
    throw error;
  }

  const actingRole = isProvider ? 'PROVIDER' : 'FINDER';
  const historyEntry = {
    actingUser: userId,
    role: actingRole,
    action: 'REJECT',
    amount: neg.proposedHourlyRate,
    message: reason ? reason.trim() : 'Offer rejected',
    timestamp: new Date(),
  };

  const updated = await Negotiation.findOneAndUpdate(
    {
      _id: negotiationId,
      status: { $in: ['PENDING', 'COUNTERED'] },
    },
    {
      $set: { status: 'REJECTED' },
      $push: { history: historyEntry },
    },
    { new: true }
  );

  if (!updated) {
    const error = new Error('Unable to reject negotiation. Status has already changed.');
    error.statusCode = 409;
    throw error;
  }

  // Realtime notification to other party on rejection
  try {
    const targetRecipient = isProvider ? updated.finder : updated.provider;
    await createAndSendNotification({
      recipient: targetRecipient,
      type: 'NEGOTIATION_REJECTED',
      title: 'Price Negotiation Declined',
      message: `Price negotiation was declined.${reason ? ` Reason: "${reason.trim()}"` : ''}`,
      data: {
        negotiationId: updated._id,
        reason: reason ? reason.trim() : '',
      },
      relatedNegotiation: updated._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [Notification] Non-fatal reject notification error:', notifErr.message);
  }

  return updated;
};

/**
 * Finder withdraws their pending or countered offer
 */
export const withdrawOffer = async ({ negotiationId, finderId, message = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
    const error = new Error('Invalid negotiation ID format.');
    error.statusCode = 400;
    throw error;
  }

  const neg = await Negotiation.findById(negotiationId);
  if (!neg) {
    const error = new Error('Price negotiation not found.');
    error.statusCode = 404;
    throw error;
  }

  if (neg.finder.toString() !== finderId.toString()) {
    const error = new Error('Access denied: Only the offer creator can withdraw this negotiation.');
    error.statusCode = 403;
    throw error;
  }

  if (!['PENDING', 'COUNTERED'].includes(neg.status)) {
    const error = new Error(`Cannot withdraw negotiation in '${neg.status}' status.`);
    error.statusCode = 400;
    throw error;
  }

  const historyEntry = {
    actingUser: finderId,
    role: 'FINDER',
    action: 'WITHDRAW',
    amount: neg.proposedHourlyRate,
    message: message ? message.trim() : 'Offer withdrawn by Finder',
    timestamp: new Date(),
  };

  const updated = await Negotiation.findOneAndUpdate(
    {
      _id: negotiationId,
      status: { $in: ['PENDING', 'COUNTERED'] },
      finder: finderId,
    },
    {
      $set: { status: 'WITHDRAWN' },
      $push: { history: historyEntry },
    },
    { new: true }
  );

  if (!updated) {
    const error = new Error('Unable to withdraw offer. Status has already changed.');
    error.statusCode = 409;
    throw error;
  }

  // Realtime notification to provider on offer withdrawal
  try {
    await createAndSendNotification({
      recipient: updated.provider,
      type: 'NEGOTIATION_WITHDRAWN',
      title: 'Price Offer Withdrawn',
      message: `The driver withdrew their price offer.`,
      data: {
        negotiationId: updated._id,
      },
      relatedNegotiation: updated._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [Notification] Non-fatal withdraw notification error:', notifErr.message);
  }

  return updated;
};

