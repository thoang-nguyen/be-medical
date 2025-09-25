import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { RoomsService } from '../room.service';
import { createReadStream, existsSync } from 'fs';
import { extname } from 'path';
import { MyGateway } from '../../gateway/gateway.gateway';
import { TraceService } from '../trace.service';
import { ApiTags, ApiOperation, ApiParam, ApiBody, ApiResponse, ApiProduces } from '@nestjs/swagger';
import { FileReviewDto } from '../../common/dto';
import { FileReviewResponseDto, ErrorResponseDto } from '../../common/dto/response.dto';

@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly gateway: MyGateway,
    private readonly traceService: TraceService,
  ) {}

  @Post(':fileId/review')
  @ApiOperation({ summary: 'Review a file' })
  @ApiParam({ name: 'fileId', description: 'File ID to review' })
  @ApiBody({ type: FileReviewDto })
  @ApiResponse({ status: 200, description: 'Review completed successfully', type: FileReviewResponseDto })
  @ApiResponse({ status: 404, description: 'File not found', type: ErrorResponseDto })
  async reviewFile(
    @Param('fileId') fileId: string,
    @Body() reviewDto: FileReviewDto,
  ): Promise<FileReviewResponseDto> {
    const result = await this.roomsService.reviewFile(
      fileId,
      reviewDto.doctorId,
      reviewDto.comments,
    );

    if (result.already_reviewed) {
      // Emit WebSocket event for already reviewed file
      const file = await this.roomsService.getFileById(fileId);
      this.gateway.emitFileAlreadyReviewed(file.roomId, fileId);
    } else {
      // Emit WebSocket event for new review
      const file = await this.roomsService.getFileById(fileId);
      this.gateway.emitFileReviewed(file.roomId, fileId, result.review);
    }

    return result;
  }
  
  @Get(':fileId/view')
  @ApiOperation({ summary: 'View/download file preview' })
  @ApiParam({ name: 'fileId', description: 'File ID to view' })
  @ApiResponse({
    status: 200,
    description: 'File content stream',
    content: {
      'application/pdf': { schema: { type: 'string', format: 'binary' } },
      'image/jpeg': { schema: { type: 'string', format: 'binary' } },
      'image/png': { schema: { type: 'string', format: 'binary' } },
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { schema: { type: 'string', format: 'binary' } }
    }
  })
  @ApiProduces('application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
  async viewFile(@Param('fileId') fileId: string, @Res() res: any) {
    try {
      const file = await this.roomsService.getFileById(fileId);
      
      // Publish trace event for file view
      this.traceService.traceFileViewed(fileId, file.roomId, file.traceId);
      
      if (!existsSync(file.diskPath)) {
        throw new NotFoundException('File not found on disk');
      }

      // Get file extension to determine content type
      const fileExt = extname(file.originalName).toLowerCase();
      const contentTypeMap = {
        '.pdf': 'application/pdf',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.bmp': 'image/bmp',
        '.webp': 'image/webp',
      };

      const contentType = contentTypeMap[fileExt] || 'application/octet-stream';

      // Set response headers
      res.header('Content-Type', contentType);
      res.header('Content-Disposition', `inline; filename="${file.originalName}"`);
      res.header('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour

      // For Fastify, we need to use res.send() with the stream
      const fileStream = createReadStream(file.diskPath);
      
      // Handle stream errors
      fileStream.on('error', (error) => {
        if (!res.sent) {
          res.status(500).send({ message: 'Error reading file' });
        }
      });
      
      // Send the stream
      res.send(fileStream);
      
    } catch (error) {      
      if (error.name === 'CastError') {
        throw new NotFoundException('Invalid file ID format');
      }
      
      if (error instanceof NotFoundException) {
        throw error;
      }
      
      throw new NotFoundException('File not found');
    }
  }
}