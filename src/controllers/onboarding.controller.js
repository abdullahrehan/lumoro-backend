import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { uploadFile } from '../integrations/cloudinary.client.js';
import { AppError } from '../errors/app-error.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import {
  getTeacherOnboardingStatus,
  submitTeacherDocuments,
  submitTeacherIntroVideo,
  submitTeacherGig,
  submitTeacherPayout,
  agreeToTerms,
  submitStudentOnboarding,
} from '../services/onboarding.service.js';

export const teacherStatus = asyncHandler(async (req, res) => {
  const profile = await getTeacherOnboardingStatus(req.user.id);
  ok(res, { profile });
});

export const teacherDocuments = asyncHandler(async (req, res) => {
  const profile = await submitTeacherDocuments(req.user.id, req.body);
  ok(res, { profile });
});

const UPLOAD_FIELDS = new Set(['cv', 'certification', 'profile-image', 'gig-image']);

export const teacherUploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded');
  const { field } = req.params; // cv | certification | profile-image | gig-image
  if (!UPLOAD_FIELDS.has(field)) throw AppError.badRequest('Unknown upload field');

  const profile = await TeacherProfile.findOne({ user: req.user.id });
  if (!profile) throw AppError.notFound('Teacher profile not found');

  const isDocumentsUpload = field === 'cv' || field === 'profile-image' || field === 'certification';
  if (isDocumentsUpload && profile.verification.stage === 'documents' && profile.verification.documentsSubmitted) {
    throw AppError.conflict('Your documents have already been submitted and are awaiting review');
  }

  const { url } = await uploadFile(req.file, `teachers/${req.user.id}/${field}`);

  if (field === 'cv') profile.cvUrl = url;
  else if (field === 'profile-image') profile.profileImageUrl = url;
  else if (field === 'gig-image') profile.gig.images.push(url);
  else if (field === 'certification') {
    profile.certifications.push({ name: req.file.originalname, url, type: req.file.mimetype.includes('pdf') ? 'pdf' : req.file.mimetype.includes('image') ? 'image' : 'doc' });
  }
  await profile.save();
  ok(res, { profile });
});

export const teacherIntroVideo = asyncHandler(async (req, res) => {
  const profile = await submitTeacherIntroVideo(req.user.id, req.body);
  ok(res, { profile });
});

export const teacherGig = asyncHandler(async (req, res) => {
  const profile = await submitTeacherGig(req.user.id, req.body);
  ok(res, { profile });
});

export const teacherPayout = asyncHandler(async (req, res) => {
  const profile = await submitTeacherPayout(req.user.id, req.body);
  ok(res, { profile });
});

export const teacherAgreeTerms = asyncHandler(async (req, res) => {
  const profile = await agreeToTerms(req.user.id);
  ok(res, { profile });
});

export const studentOnboarding = asyncHandler(async (req, res) => {
  const profile = await submitStudentOnboarding(req.user.id, req.body);
  ok(res, { profile });
});
