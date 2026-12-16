import mongoose from 'mongoose';
import ProviderDocument from '../models/ProviderDocument.js';
import Complaint from '../models/Complaint.js';
import ParkingListing from '../models/ParkingListing.js';
import { geminiService } from '../services/gemini.service.js';
import { cloudinaryService } from '../services/cloudinary.service.js';

/**
 * @desc    AI-Assisted Provider Document Analysis (Admin only)
 * @route   POST /api/admin/documents/:id/ai-analysis
 * @access  Private (ADMIN)
 */
export const analyzeDocumentAI = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    // Explicitly select cloudinaryPublicId for signed URL generation
    const document = await ProviderDocument.findById(id)
      .select('+cloudinaryPublicId')
      .populate('user', 'name email')
      .populate('provider', 'businessName address phoneNumber');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Provider document not found.',
      });
    }

    // Generate short-lived signed access URL
    let accessUrl = null;
    try {
      accessUrl = cloudinaryService.generateSignedDocumentUrl(document.cloudinaryPublicId, {
        resourceType: document.resourceType || 'image',
        format: document.format || 'pdf',
        expiresInSeconds: 300,
      });
    } catch (urlErr) {
      // Fallback if cloud storage mock does not supply full URL
      accessUrl = `https://res.cloudinary.com/mock/private/${document.cloudinaryPublicId}`;
    }

    const analysis = await geminiService.analyzeProviderDocument({
      documentType: document.documentType,
      originalFilename: document.originalFilename,
      mimeType: document.mimeType,
      accessUrl,
      providerInfo: {
        name: document.user?.name,
        email: document.user?.email,
        businessName: document.provider?.businessName,
        address: document.provider?.address,
      },
    });

    // Store analysis against the document without modifying verificationStatus
    document.aiAnalysis = {
      analyzedAt: new Date(),
      analyzedBy: req.user._id,
      documentType: analysis.documentType,
      extractedInformation: analysis.extractedInformation,
      verificationObservations: analysis.verificationObservations,
      potentialIssues: analysis.potentialIssues,
      confidence: analysis.confidence,
      recommendation: analysis.recommendation,
      rawModel: analysis.rawModel || process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    };

    await document.save();

    return res.status(200).json({
      success: true,
      message: 'Document analyzed with Gemini AI.',
      analysis: document.aiAnalysis,
      document: {
        _id: document._id,
        documentType: document.documentType,
        originalFilename: document.originalFilename,
        verificationStatus: document.verificationStatus, // Stays unchanged
        aiAnalysis: document.aiAnalysis,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Smart Parking Listing Price Suggestions (Provider only)
 * @route   POST /api/provider/listings/ai-price-suggestion
 * @access  Private (PROVIDER)
 */
export const suggestPriceAI = async (req, res, next) => {
  try {
    const {
      listingId,
      city,
      locality,
      parkingType,
      vehicleTypes,
      facilities,
      totalSpots,
      currentHourlyRate,
      currentDailyRate,
    } = req.body;

    let targetCity = city;
    let targetLocality = locality || '';
    let targetParkingType = parkingType || 'OPEN_PARKING';
    let targetVehicles = vehicleTypes || ['CAR'];
    let targetFacilities = facilities || [];
    let targetSpots = totalSpots || 1;
    let targetHourly = currentHourlyRate;
    let targetDaily = currentDailyRate;

    // If listingId is provided, retrieve listing and enforce provider ownership
    if (listingId) {
      if (!mongoose.Types.ObjectId.isValid(listingId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid listing ID format.',
        });
      }

      const listing = await ParkingListing.findById(listingId);
      if (!listing) {
        return res.status(404).json({
          success: false,
          message: 'Parking listing not found.',
        });
      }

      // Enforce ownership: Provider can only request suggestions for their own listings
      if (listing.provider.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You do not own this parking listing.',
        });
      }

      targetCity = targetCity || listing.city;
      targetLocality = targetLocality || listing.address;
      targetParkingType = targetParkingType || listing.parkingType;
      targetVehicles = targetVehicles && targetVehicles.length > 0 ? targetVehicles : listing.vehicleTypes;
      targetFacilities = targetFacilities && targetFacilities.length > 0 ? targetFacilities : listing.facilities;
      targetSpots = targetSpots || listing.totalSpots;
      targetHourly = targetHourly || listing.hourlyRate;
      targetDaily = targetDaily || listing.dailyRate;
    }

    if (!targetCity || typeof targetCity !== 'string' || targetCity.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid city name (at least 2 characters) for price estimation.',
      });
    }

    const suggestion = await geminiService.suggestParkingPrice({
      city: targetCity.trim(),
      locality: targetLocality.trim(),
      parkingType: targetParkingType,
      vehicleTypes: targetVehicles,
      facilities: targetFacilities,
      totalSpots: targetSpots,
      currentHourlyRate: targetHourly,
      currentDailyRate: targetDaily,
    });

    return res.status(200).json({
      success: true,
      message: 'Smart price suggestions generated successfully.',
      suggestion,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    AI-Assisted Admin Complaint and Incident Summary (Admin only)
 * @route   POST /api/admin/complaints/:id/ai-summary
 * @access  Private (ADMIN)
 */
export const summarizeComplaintAI = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint ID format.',
      });
    }

    const complaint = await Complaint.findById(id)
      .populate('reporter', 'name email role')
      .populate('booking')
      .populate('investigationNotes.admin', 'name email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint record not found.',
      });
    }

    const summary = await geminiService.summarizeComplaint({
      complaint,
      booking: complaint.booking,
      reporter: complaint.reporter,
      investigationNotes: complaint.investigationNotes || [],
    });

    // Store summary on complaint without altering status
    complaint.aiSummary = {
      summarizedAt: new Date(),
      summarizedBy: req.user._id,
      briefSummary: summary.briefSummary,
      keyEvents: summary.keyEvents,
      reportedConcerns: summary.reportedConcerns,
      investigationSummary: summary.investigationSummary,
      missingInformation: summary.missingInformation,
      suggestedQuestions: summary.suggestedQuestions,
      safetyConcerns: summary.safetyConcerns,
      rawModel: summary.rawModel || process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    };

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Complaint summary generated with Gemini AI.',
      summary: complaint.aiSummary,
      complaint: {
        _id: complaint._id,
        status: complaint.status, // Stays unchanged
        category: complaint.category,
        title: complaint.title,
        aiSummary: complaint.aiSummary,
      },
    });
  } catch (error) {
    next(error);
  }
};

