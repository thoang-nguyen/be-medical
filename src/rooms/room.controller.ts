// files.controller.ts
import {
  Controller,
  Post,
  Param,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RoomsService } from './room.service';
import { ApiTags, ApiOperation, ApiParam, ApiBody, ApiResponse } from '@nestjs/swagger';

@ApiTags('rooms')
@Controller('rooms/:roomId/files')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @ApiOperation({ summary: 'Upload file to room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiBody({
    description: 'File upload with multipart/form-data. Supported formats: .pdf, .docx, .jpg, .jpeg, .png',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File to upload (PDF, DOCX, JPG, JPEG, or PNG only)'
        }
      },
      required: ['file']
    }
  })
  @ApiResponse({
    status: 201,
    description: 'File uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        fileId: { type: 'string' },
        traceId: { type: 'string' }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid file format or type',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        message: { type: 'string', example: 'Unsupported file format. Only .pdf, .docx, .jpg, .jpeg, .png files are allowed.' },
        error: { type: 'string', example: 'Bad Request' }
      }
    }
  })
  async uploadFile(
    @Param('roomId') roomId: string,
    @Body() body: any,
  ) {
    const data = await body.file; // Access the file part directly
    
    // Validate file format
    const allowedExtensions = ['.pdf', '.docx', '.jpg', '.jpeg', '.png'];
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/jpg', 
      'image/png'
    ];
    
    // Check file extension
    const fileExtension = data.filename ? data.filename.toLowerCase().substring(data.filename.lastIndexOf('.')) : '';
    if (!allowedExtensions.includes(fileExtension)) {
      throw new BadRequestException(
        `Unsupported file format. Only ${allowedExtensions.join(', ')} files are allowed.`
      );
    }
    
    // Check MIME type
    if (!allowedMimeTypes.includes(data.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type. Only PDF, DOCX, JPG, JPEG, and PNG files are allowed.`
      );
    }
    
    const traceId = randomUUID();

    const metadata = {
      roomId,
      originalName: data.filename,
      mimeType: data.mimetype,
      size: data.toBuffer().length, // Get size from buffer
    };
    
    // You'll need to pass the file stream or buffer to your service
    return this.roomsService.uploadFile(data, metadata, traceId);
  }
}