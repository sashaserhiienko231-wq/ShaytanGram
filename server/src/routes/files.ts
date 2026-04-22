import { Router } from 'express';
import { fileController } from '@/controllers/fileController';
import { authenticateToken } from '@/middleware/auth';
import { uploadMiddleware } from '@/middleware/upload';

const router = Router();

// All file routes require authentication
router.use(authenticateToken);

// Upload file
router.post('/upload', uploadMiddleware.single('file'), fileController.uploadFile);

// Get file by ID
router.get('/:id', fileController.getFile);

// Download file
router.get('/:id/download', fileController.downloadFile);

// Delete file
router.delete('/:id', fileController.deleteFile);

// Get file metadata
router.get('/:id/metadata', fileController.getFileMetadata);

// Get file thumbnail
router.get('/:id/thumbnail', fileController.getThumbnail);

export default router;
