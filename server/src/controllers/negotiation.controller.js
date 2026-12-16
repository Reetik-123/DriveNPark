import {
  createOffer,
  getNegotiationById,
  getFinderNegotiations,
  getProviderNegotiations,
  acceptNegotiation,
  counterOffer,
  rejectNegotiation,
  withdrawOffer,
} from '../services/negotiation.service.js';
import {
  validateOfferInput,
  validateCounterOfferInput,
  validateRejectInput,
} from '../validators/negotiation.validator.js';

/**
 * @desc    Create a new price offer for an approved parking spot
 * @route   POST /api/negotiations
 * @access  Private (FINDER role only)
 */
export const createOfferHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateOfferInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { listingId, proposedHourlyRate, startTime, endTime, spotsRequested, message } = req.body;

    const negotiation = await createOffer({
      finderId: req.user._id,
      listingId,
      proposedHourlyRate,
      startTime,
      endTime,
      spotsRequested,
      message,
    });

    return res.status(201).json({
      success: true,
      message: 'Price offer submitted successfully. Awaiting Provider response.',
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all negotiations initiated by authenticated Finder
 * @route   GET /api/negotiations/my
 * @access  Private (FINDER role only)
 */
export const getMyNegotiations = async (req, res, next) => {
  try {
    const negotiations = await getFinderNegotiations(req.user._id, req.query);

    return res.status(200).json({
      success: true,
      count: negotiations.length,
      negotiations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all incoming negotiations for listings owned by authenticated Provider
 * @route   GET /api/negotiations/incoming
 * @access  Private (PROVIDER role only)
 */
export const getIncomingNegotiations = async (req, res, next) => {
  try {
    const negotiations = await getProviderNegotiations(req.user._id, req.query);

    return res.status(200).json({
      success: true,
      count: negotiations.length,
      negotiations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get detailed negotiation status and full negotiation history
 * @route   GET /api/negotiations/:id
 * @access  Private (FINDER or PROVIDER parties, or ADMIN)
 */
export const getNegotiationDetails = async (req, res, next) => {
  try {
    const negotiation = await getNegotiationById(req.params.id, req.user._id, req.user.role);

    return res.status(200).json({
      success: true,
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept an active price offer or counteroffer
 * @route   PATCH /api/negotiations/:id/accept
 * @access  Private (PROVIDER for pending offers, FINDER for counteroffers)
 */
export const acceptOfferHandler = async (req, res, next) => {
  try {
    const { message } = req.body || {};

    const negotiation = await acceptNegotiation({
      negotiationId: req.params.id,
      userId: req.user._id,
      userRole: req.user.role,
      message,
    });

    return res.status(200).json({
      success: true,
      message: `Offer accepted at ₹${negotiation.agreedHourlyRate}/hr. You can now proceed to book.`,
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Provider submits a counteroffer with a new price
 * @route   PATCH /api/negotiations/:id/counter
 * @access  Private (PROVIDER role only)
 */
export const counterOfferHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateCounterOfferInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { proposedHourlyRate, message } = req.body;

    const negotiation = await counterOffer({
      negotiationId: req.params.id,
      providerId: req.user._id,
      counterHourlyRate: proposedHourlyRate,
      message,
    });

    return res.status(200).json({
      success: true,
      message: `Counteroffer submitted at ₹${negotiation.proposedHourlyRate}/hr.`,
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a price offer or counteroffer
 * @route   PATCH /api/negotiations/:id/reject
 * @access  Private (FINDER or PROVIDER parties)
 */
export const rejectOfferHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateRejectInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { reason, message } = req.body || {};

    const negotiation = await rejectNegotiation({
      negotiationId: req.params.id,
      userId: req.user._id,
      userRole: req.user.role,
      reason: reason || message,
    });

    return res.status(200).json({
      success: true,
      message: 'Negotiation has been rejected.',
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Finder withdraws their pending or countered offer
 * @route   PATCH /api/negotiations/:id/withdraw
 * @access  Private (FINDER role only)
 */
export const withdrawOfferHandler = async (req, res, next) => {
  try {
    const { message } = req.body || {};

    const negotiation = await withdrawOffer({
      negotiationId: req.params.id,
      finderId: req.user._id,
      message,
    });

    return res.status(200).json({
      success: true,
      message: 'Offer withdrawn successfully.',
      negotiation,
    });
  } catch (error) {
    next(error);
  }
};

