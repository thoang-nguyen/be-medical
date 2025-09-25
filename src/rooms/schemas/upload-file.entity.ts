// files/schemas/upload-file.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UploadFileDocument = UploadFile & Document;

@Schema({ timestamps: true })
export class UploadFile {
  @Prop({ required: true })
  originalName: string; // matches `file.filename`

  @Prop({ required: true })
  mimeType: string; // matches `file.mimetype`

  @Prop({ required: true })
  size: number;

  @Prop({ required: true })
  roomId: string;

  @Prop({ required: true, unique: true })
  traceId: string;

  @Prop({ required: true })
  diskPath: string; // matches `filePath`

  @Prop({ default: 'processing' })
  status: string;

  @Prop()
  previewUrl: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UploadFileSchema = SchemaFactory.createForClass(UploadFile);