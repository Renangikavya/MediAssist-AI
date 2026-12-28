import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { MAX_PROFILE_PHOTO_SIZE, MAX_REPORT_FILE_SIZE, removePrivateFile, saveProfilePhoto, saveReportFile } from '../services/privateFiles.js';
import { transitionReport } from '../services/careService.js';

export const filesRouter = Router();
filesRouter.use(authenticate);

const reportUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_REPORT_FILE_SIZE, files: 1 } }).single('file');
const photoUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PROFILE_PHOTO_SIZE, files: 1 } }).single('file');

function uploadMiddleware(parser) {
  return (req, res, next) => parser(req, res, (error) => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: { message: 'File exceeds the upload size limit' } });
    if (error.code?.startsWith('LIMIT_')) return res.status(400).json({ error: { message: 'Upload must contain exactly one file' } });
    return next(error);
  });
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

filesRouter.post('/reports/:reportId', uploadMiddleware(reportUpload), async (req, res, next) => {
  let stored;
  try {
    if (req.auth.role !== 'ADMIN') throw httpError(403, 'Admin access required');
    if (!req.file) throw httpError(400, 'A report file is required');
    stored = await saveReportFile(req.file.buffer, req.file.mimetype);
    const report = await transitionReport({
      user: req.auth,
      reportId: req.params.reportId,
      status: 'UPLOADED',
      fileName: req.file.originalname,
      fileStorageKey: stored.key,
      fileMimeType: stored.mimeType,
      fileSize: stored.size,
    });
    return res.status(200).json({ report });
  } catch (error) {
    if (stored) await removePrivateFile(stored.key).catch(() => {});
    return next(error);
  }
});

filesRouter.get('/reports/:reportId', async (req, res, next) => {
  try {
    const report = await prisma.report.findUnique({
      where: { id: req.params.reportId },
      select: {
        id: true,
        patientId: true,
        doctorId: true,
        status: true,
        fileName: true,
        fileStorageKey: true,
        fileMimeType: true,
      },
    });
    if (!report || !report.fileStorageKey || report.status !== 'AVAILABLE') throw httpError(404, 'Report file not found');
    const isPatientOwner = req.auth.role === 'PATIENT' && req.auth.patient?.id === report.patientId;
    const isDoctorOwner = req.auth.role === 'DOCTOR' && req.auth.doctor?.id === report.doctorId;
    if (req.auth.role !== 'ADMIN' && !isPatientOwner && !isDoctorOwner) throw httpError(404, 'Report file not found');

    const { createReadStream } = await import('node:fs');
    const { pipeline } = await import('node:stream/promises');
    const { default: path } = await import('node:path');
    const { resolvePrivateFilePath } = await import('../services/privateFiles.js');
    res.set({
      'Content-Type': report.fileMimeType,
      'Content-Disposition': `attachment; filename="${path.basename(report.fileName || 'report').replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    await pipeline(createReadStream(resolvePrivateFilePath(report.fileStorageKey)), res);
  } catch (error) {
    return next(error);
  }
});

filesRouter.post('/profile-photos/:userId', uploadMiddleware(photoUpload), async (req, res, next) => {
  let stored;
  try {
    const target = await prisma.user.findUnique({
      where: { id: req.params.userId },
      select: { id: true, role: true, doctor: { select: { id: true } }, patient: { select: { id: true } } },
    });
    if (!target) throw httpError(404, 'User not found');
    const allowed = (req.auth.role === 'PATIENT' && req.auth.id === target.id)
      || (req.auth.role === 'ADMIN' && target.role === 'DOCTOR');
    if (!allowed) throw httpError(403, 'You cannot update this profile photo');
    if (!req.file) throw httpError(400, 'An image file is required');

    stored = await saveProfilePhoto(req.file.buffer, req.file.mimetype);
    await prisma.$transaction(async (tx) => {
      const previous = await tx.user.findUnique({ where: { id: target.id }, select: { profilePhotoKey: true } });
      await tx.user.update({
        where: { id: target.id },
        data: { profilePhotoKey: stored.key, profilePhotoMimeType: stored.mimeType },
      });
      await tx.auditLog.create({ data: {
        id: `audit-${randomUUID()}`,
        actorId: req.auth.id,
        actorName: req.auth.name,
        role: req.auth.role,
        action: 'Profile photo updated',
        resource: target.id,
        createdAt: new Date(),
      } });
      req.previousPhotoKey = previous?.profilePhotoKey;
    });
    if (req.previousPhotoKey) await removePrivateFile(req.previousPhotoKey).catch(() => {});
    return res.status(200).json({ photoUrl: `/api/files/profile-photos/${encodeURIComponent(target.id)}` });
  } catch (error) {
    if (stored) await removePrivateFile(stored.key).catch(() => {});
    return next(error);
  }
});

filesRouter.get('/profile-photos/:userId', async (req, res, next) => {
  try {
    const target = await prisma.user.findUnique({
      where: { id: req.params.userId },
      select: { id: true, role: true, profilePhotoKey: true, profilePhotoMimeType: true },
    });
    if (!target?.profilePhotoKey) throw httpError(404, 'Profile photo not found');
    if (target.role === 'PATIENT' && req.auth.id !== target.id && req.auth.role !== 'ADMIN') {
      throw httpError(404, 'Profile photo not found');
    }
    const { createReadStream } = await import('node:fs');
    const { pipeline } = await import('node:stream/promises');
    const { resolvePrivateFilePath } = await import('../services/privateFiles.js');
    res.set({
      'Content-Type': target.profilePhotoMimeType || 'image/jpeg',
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    await pipeline(createReadStream(resolvePrivateFilePath(target.profilePhotoKey)), res);
  } catch (error) { return next(error); }
});