import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your-secret-key',
    });
  }

  async validate(payload: any) {
    // Handle different token types
    if (payload.type === 'room_access') {
      return { 
        userId: payload.sub, 
        doctorId: payload.doctorId, 
        roomId: payload.roomId,
        type: payload.type 
      };
    }
    
    // Default token format
    return { userId: payload.sub, username: payload.username };
  }
}