import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FileReviewDocument = FileReview & Document;

@Schema({ timestamps: true })
export class FileReview {
  @Prop({ required: true, type: Types.ObjectId, ref: 'UploadFile' })
  fileId: Types.ObjectId;

  @Prop({ required: true })
  doctorId: string; // ID của bác sĩ thực hiện review

  @Prop({ required: true })
  traceId: string;

  @Prop({ required: true })
  roomId: string;

  @Prop()
  comments?: string; // Ghi chú của bác sĩ (nếu có)

  @Prop({ default: 'reviewed' })
  status: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const FileReviewSchema = SchemaFactory.createForClass(FileReview);