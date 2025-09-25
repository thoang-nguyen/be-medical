import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'testuser', description: 'Username for login' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'testpass', description: 'Password for login' })
  @IsString()
  password: string;
}

export class RoomTokenDto {
  @ApiProperty({ example: 'dr001', description: 'Doctor ID' })
  @IsString()
  doctorId: string;

  @ApiProperty({ example: 'room_demo', description: 'Room ID' })
  @IsString()
  roomId: string;
}

export class FileReviewDto {
  @ApiProperty({ example: 'dr001', description: 'Doctor ID performing the review' })
  @IsString()
  doctorId: string;

  @ApiProperty({ 
    example: 'File looks good, no issues found', 
    description: 'Optional review comments',
    required: false 
  })
  @IsOptional()
  @IsString()
  comments?: string;
}