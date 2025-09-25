import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async generateToken(payload: { userId: string; username: string }): Promise<string> {
    return this.jwtService.sign({
      sub: payload.userId,
      username: payload.username,
    });
  }

  async generateRoomToken(payload: { doctorId: string; roomId: string }): Promise<string> {
    return this.jwtService.sign({
      doctorId: payload.doctorId,
      roomId: payload.roomId,
      sub: payload.doctorId,
      type: 'room_access',
    });
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}