import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { UploadFile, UploadFileDocument } from './schemas/upload-file.entity';
import { FileReview, FileReviewDocument } from './schemas/file-review.entity';
import { nanoid } from 'nanoid';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { writeFile } from 'fs/promises';
import { ClientProxy } from '@nestjs/microservices';
import { randomUUID } from 'crypto';
import { TraceService } from './trace.service';

@Injectable()
export class RoomsService {
  constructor(
    @InjectModel(UploadFile.name)
    private readonly uploadFileModel: Model<UploadFileDocument>,
    @InjectModel(FileReview.name)
    private readonly fileReviewModel: Model<FileReviewDocument>,
    @InjectQueue('file-queue')
    private readonly fileQueue: Queue,
    @Inject('NATS_SERVICE')
    private readonly natsClient: ClientProxy,
    private readonly traceService: TraceService,
  ) {}

  // Change the method signature to accept a Fastify multipart file object
  async uploadFile(file: any, metadata: any, traceId: string) {
    const fileName = `${nanoid()}-${file.filename}`;
    const uploadsDir = join(__dirname, '..', '..', 'uploads');
    const filePath = join(uploadsDir, fileName);

    // Get the buffer from the file stream
    const buffer = await file.toBuffer();

    try {
      // Ensure uploads directory exists
      const { mkdir } = await import('fs/promises');
      await mkdir(uploadsDir, { recursive: true });

      // Save file to disk
      await writeFile(filePath, buffer);

      // Save metadata to MongoDB
      const newFile = await this.uploadFileModel.create({
        originalName: file.filename,
        mimeType: file.mimetype,
        size: buffer.length,
        roomId: metadata.roomId,
        traceId: traceId,
        diskPath: filePath,
        status: 'processing', // Set initial status
      });

      // Add job to Bull queue
      await this.fileQueue.add('file.process', {
        fileId: newFile._id,
        traceId,
        filePath,
      });

      // Publish trace event for file upload
      this.traceService.traceFileUploaded(String(newFile._id), metadata.roomId, traceId);

      return {
        message: 'File upload successful. Processing in background.',
        fileId: newFile._id,
        traceId,
      };
    } catch (error) {
      await unlink(filePath).catch(() => {});
      throw error;
    }
  }

  async getFilesByRoomId(roomId: string) {
    return await this.uploadFileModel.find({ roomId }).exec();
  }

  async getAllFiles() {
    return await this.uploadFileModel.find().exec();
  }

  async updateFilePreviewUrl(fileId: string, previewUrl: string) {
    return await this.uploadFileModel.findByIdAndUpdate(
      fileId,
      { previewUrl },
      { new: true }
    );
  }

  async reviewFile(fileId: string, doctorId: string, comments?: string) {
    // Check if file exists
    const file = await this.uploadFileModel.findById(fileId);
    if (!file) {
      throw new NotFoundException('File not found');
    }

    // Check if already reviewed
    const existingReview = await this.fileReviewModel.findOne({ fileId });
    if (existingReview) {
      return {
        already_reviewed: true,
        message: 'File has already been reviewed',
        review: existingReview,
      };
    }

    const traceId = randomUUID();

    // Create review record
    const review = await this.fileReviewModel.create({
      fileId,
      doctorId,
      traceId,
      roomId: file.roomId,
      comments,
      status: 'reviewed',
    });

    // Update file status
    await this.uploadFileModel.findByIdAndUpdate(fileId, {
      status: 'reviewed',
    });

    // Publish NATS events
    this.natsClient.emit('report.file.reviewed', {
      fileId,
      roomId: file.roomId,
      doctorId,
      traceId,
      reviewId: review._id,
      timestamp: new Date().toISOString(),
    });

    // Publish trace event
    this.traceService.traceFileReviewed(fileId, file.roomId, traceId, doctorId);

    return {
      already_reviewed: false,
      message: 'File reviewed successfully',
      review,
    };
  }

  async getFileById(fileId: string) {
    const file = await this.uploadFileModel.findById(fileId);
    if (!file) {
      throw new NotFoundException('File not found');
    }
    return file;
  }
}
