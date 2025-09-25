import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { LoginDto, RoomTokenDto } from '../common/dto';
import { AuthResponseDto, ErrorResponseDto } from '../common/dto/response.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'User login' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials', type: ErrorResponseDto })
  async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto | ErrorResponseDto> {
    // Simple authentication - in real app, validate against database
    if (!loginDto.username || !loginDto.password) {
      return { message: 'Username and password are required' };
    }

    const token = await this.authService.generateToken({
      userId: 'user_' + Math.random().toString(36).substr(2, 9),
      username: loginDto.username,
    });
    
    return {
      access_token: token,
      message: 'Login successful',
    };
  }

  @Post('room-token')
  @ApiOperation({ summary: 'Generate room access token' })
  @ApiBody({ type: RoomTokenDto })
  @ApiResponse({ status: 200, description: 'Room token generated successfully', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request', type: ErrorResponseDto })
  async generateRoomToken(@Body() tokenDto: RoomTokenDto): Promise<AuthResponseDto | ErrorResponseDto> {
    if (!tokenDto.doctorId || !tokenDto.roomId) {
      return { message: 'Doctor ID and Room ID are required' };
    }

    const token = await this.authService.generateRoomToken({
      doctorId: tokenDto.doctorId,
      roomId: tokenDto.roomId,
    });
    
    return {
      access_token: token,
      message: 'Room token generated successfully',
      doctorId: tokenDto.doctorId,
      roomId: tokenDto.roomId,
    };
  }
}