import { Response } from 'express';
import { db } from '@/config/database';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { AuthRequest } from '@/middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import sharp from 'sharp';
import { logger } from '@/utils/logger';
import path from 'path';

class FileController {
  uploadFile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const file = req.file;

    if (!file) {
      throw createError('No file provided', 400);
    }

    // Calculate file hash
    const fileHash = createHash('sha256').update(file.buffer).digest('hex');

    // Check if file already exists
    const existingFile = await db('files')
      .where({ file_hash: fileHash })
      .first();

    if (existingFile) {
      return res.json({
        message: 'File already exists',
        file: existingFile
      });
    }

    // Generate file URL (in production, this would be a CDN URL)
    const fileUrl = `/api/files/${fileHash}`;
    const filePath = path.join(process.env.UPLOAD_PATH || './uploads', fileHash);

    // Create thumbnail for images
    let thumbnailUrl: string | undefined;
    if (file.mimetype.startsWith('image/')) {
      try {
        const thumbnailBuffer = await sharp(file.buffer)
          .resize(200, 200, { fit: 'cover' })
          .jpeg({ quality: 80 })
          .toBuffer();

        const thumbnailHash = createHash('sha256')
          .update(thumbnailBuffer)
          .digest('hex');
        
        thumbnailUrl = `/api/files/${thumbnailHash}/thumbnail`;
        
        // Save thumbnail (in production, this would be uploaded to CDN)
        // await fs.writeFile(path.join(process.env.UPLOAD_PATH, thumbnailHash), thumbnailBuffer);
      } catch (error) {
        logger.warn('Failed to create thumbnail:', error);
      }
    }

    // Save file record
    const [savedFile] = await db('files')
      .insert({
        id: uuidv4(),
        uploaded_by: userId,
        original_name: file.originalname,
        file_name: fileHash,
        file_path: filePath,
        file_url: fileUrl,
        mime_type: file.mimetype,
        file_size: file.size,
        file_hash: fileHash,
        thumbnail_url: thumbnailUrl,
        is_public: false
      })
      .returning('*');

    // Save file to disk (in production, this would be uploaded to CDN)
    // await fs.writeFile(filePath, file.buffer);

    logger.info(`File uploaded: ${fileHash} by user ${userId}`);

    res.status(201).json({
      message: 'File uploaded successfully',
      file: savedFile
    });
  });

  getFile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const file = await db('files')
      .where({ id })
      .first();

    if (!file) {
      throw createError('File not found', 404);
    }

    // Check if user has access to this file
    if (!file.is_public && file.uploaded_by !== userId) {
      // Check if user has access through shared messages
      const hasAccess = await db('messages')
        .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
        .where('messages.file_url', file.file_url)
        .where('chat_participants.user_id', userId)
        .first();

      if (!hasAccess) {
        throw createError('Access denied', 403);
      }
    }

    res.json({ file });
  });

  downloadFile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const file = await db('files')
      .where({ id })
      .first();

    if (!file) {
      throw createError('File not found', 404);
    }

    // Check access (same logic as getFile)
    if (!file.is_public && file.uploaded_by !== userId) {
      const hasAccess = await db('messages')
        .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
        .where('messages.file_url', file.file_url)
        .where('chat_participants.user_id', userId)
        .first();

      if (!hasAccess) {
        throw createError('Access denied', 403);
      }
    }

    // In production, you would stream the file from storage
    // const fileStream = fs.createReadStream(file.file_path);
    // res.setHeader('Content-Disposition', `attachment; filename="${file.original_name}"`);
    // res.setHeader('Content-Type', file.mime_type);
    // fileStream.pipe(res);

    res.json({
      message: 'File download URL',
      download_url: file.file_url,
      filename: file.original_name,
      mime_type: file.mime_type
    });
  });

  deleteFile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const file = await db('files')
      .where({ id, uploaded_by: userId })
      .first();

    if (!file) {
      throw createError('File not found or access denied', 404);
    }

    // Delete file record
    await db('files')
      .where({ id })
      .del();

    // Delete physical file (in production)
    // try {
    //   await fs.unlink(file.file_path);
    //   if (file.thumbnail_url) {
    //     const thumbnailPath = path.join(process.env.UPLOAD_PATH, path.basename(file.thumbnail_url));
    //     await fs.unlink(thumbnailPath);
    //   }
    // } catch (error) {
    //   logger.warn('Failed to delete physical file:', error);
    // }

    logger.info(`File deleted: ${id} by user ${userId}`);

    res.json({ message: 'File deleted successfully' });
  });

  getFileMetadata = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const file = await db('files')
      .where({ id })
      .first();

    if (!file) {
      throw createError('File not found', 404);
    }

    // Check access
    if (!file.is_public && file.uploaded_by !== userId) {
      const hasAccess = await db('messages')
        .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
        .where('messages.file_url', file.file_url)
        .where('chat_participants.user_id', userId)
        .first();

      if (!hasAccess) {
        throw createError('Access denied', 403);
      }
    }

    // Get additional metadata
    const metadata = {
      ...file,
      uploaded_by_user: await db('users')
        .where({ id: file.uploaded_by })
        .select(['id', 'username', 'display_name'])
        .first(),
      usage_count: await db('messages')
        .where('file_url', file.file_url)
        .count('* as count')
        .first()
    };

    res.json({ metadata });
  });

  getThumbnail = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const file = await db('files')
      .where({ id })
      .first();

    if (!file || !file.thumbnail_url) {
      throw createError('Thumbnail not found', 404);
    }

    // Check access
    if (!file.is_public && file.uploaded_by !== userId) {
      const hasAccess = await db('messages')
        .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
        .where('messages.file_url', file.file_url)
        .where('chat_participants.user_id', userId)
        .first();

      if (!hasAccess) {
        throw createError('Access denied', 403);
      }
    }

    // In production, you would stream the thumbnail from storage
    // const thumbnailPath = path.join(process.env.UPLOAD_PATH, path.basename(file.thumbnail_url));
    // const thumbnailStream = fs.createReadStream(thumbnailPath);
    // res.setHeader('Content-Type', 'image/jpeg');
    // thumbnailStream.pipe(res);

    res.json({
      message: 'Thumbnail URL',
      thumbnail_url: file.thumbnail_url
    });
  });
}

export const fileController = new FileController();
