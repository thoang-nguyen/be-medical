import { ApiProperty } from '@nestjs/swagger';

export class FileUploadResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  fileId: string;

  @ApiProperty({ example: 'uuid-trace-id' })
  traceId: string;

  @ApiProperty({ example: 'File upload successful. Processing in background.' })
  message: string;
}

export class FileReviewResponseDto {
  @ApiProperty({ example: false })
  already_reviewed: boolean;

  @ApiProperty({ example: 'File reviewed successfully' })
  message: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  review: any;
}

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  access_token: string;

  @ApiProperty({ example: 'Login successful' })
  message: string;

  @ApiProperty({ example: 'dr001', required: false })
  doctorId?: string;

  @ApiProperty({ example: 'room_demo', required: false })
  roomId?: string;
}

export class ErrorResponseDto {
  @ApiProperty({ example: 'Invalid credentials' })
  message: string;

  @ApiProperty({ example: 400, required: false })
  statusCode?: number;

  @ApiProperty({ example: 'Bad Request', required: false })
  error?: string;
}