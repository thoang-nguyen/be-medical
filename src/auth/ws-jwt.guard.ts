import { Injectable, CanActivate, ExecutionContext, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);
  
  constructor(private jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const client: Socket = context.switchToWs().getClient<Socket>();
    const token = this.extractTokenFromHandshake(client);

    if (!token) {
      this.logger.warn(`🚫 WebSocket auth failed: No token provided for client ${client.id}`);
      throw new WsException('Unauthorized: No token provided');
    }

    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'your-secret-key',
      });
      
      // Attach user info to client for later use
      client.data.user = payload;
      
      // Log successful authentication with doctorId resolution
      const doctorId = payload.doctorId || payload.sub || 'unknown';
      const roomId = payload.roomId || 'any';
      this.logger.log(`✅ WebSocket auth success: Doctor ${doctorId} (${client.id}) - Room: ${roomId}`);
      
      return true;
    } catch (error) {
      this.logger.warn(`🚫 WebSocket auth failed: Invalid token for client ${client.id} - ${error.message}`);
      throw new WsException('Unauthorized: Invalid token');
    }
  }

  private extractTokenFromHandshake(client: Socket): string | null {
    // Extract token from handshake auth header
    const authHeader = client.handshake.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      this.logger.debug(`Token found in Authorization header for client ${client.id}`);
      return authHeader.substring(7);
    }

    // Extract token from handshake auth object (if sent as query param)
    const token = client.handshake.auth?.token;
    if (token) {
      this.logger.debug(`Token found in auth object for client ${client.id}`);
      return token;
    }

    // Extract token from query parameters (?token=xxx)
    const queryToken = client.handshake.query?.token;
    if (queryToken && typeof queryToken === 'string') {
      this.logger.debug(`Token found in query parameter for client ${client.id}`);
      return queryToken;
    }

    this.logger.warn(`No token found in any location for client ${client.id}`);
    return null;
  }
}