import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { WsJwtGuard } from '../auth/ws-jwt.guard';
import { RoomsService } from '../rooms/room.service';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { WS_EVENTS, REDIS_CONFIG } from '../common/constants';

@WebSocketGateway({ cors: true })
export class MyGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(MyGateway.name);
  
  @WebSocketServer()
  server: Server;

  constructor(private readonly roomsService: RoomsService) {}

  async afterInit(server: Server) {
    try {
      // Set up Redis adapter for horizontal scaling
      const redisUrl = process.env.REDIS_URL || REDIS_CONFIG.DEFAULT_URL;
      const pubClient = createClient({ url: redisUrl });
      const subClient = pubClient.duplicate();
      
      await pubClient.connect();
      await subClient.connect();
      
      server.adapter(createAdapter(pubClient, subClient));
      
      this.logger.log('✅ Redis adapter initialized for WebSocket scaling');
      this.logger.log(`📡 Redis connected at: ${redisUrl}`);
    } catch (error) {
      this.logger.error('❌ Failed to initialize Redis adapter:', error);
      // Continue without Redis adapter in development
      this.logger.warn('⚠️ Running without Redis adapter - scaling limited to single instance');
    }
  }

  handleConnection(client: Socket) {
    // Extract user info from token if available
    const user = client.data.user;
    const doctorId = user?.doctorId || 'unknown';
    
    this.logger.log(`🔗 Client connected: ${client.id} (Doctor: ${doctorId})`);
  }

  handleDisconnect(client: Socket) {
    const user = client.data.user;
    const doctorId = user?.doctorId || 'unknown';
    
    this.logger.log(`🔌 Client disconnected: ${client.id} (Doctor: ${doctorId})`);
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage(WS_EVENTS.JOIN_ROOM)
  async handleJoinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const { roomId } = data;
      
      if (!roomId) {
        client.emit(WS_EVENTS.ERROR, { message: 'Room ID is required' });
        return;
      }

      // Extract user info from JWT token
      const user = client.data.user;
      const doctorId = user?.doctorId || user?.userId || 'unknown';
      
      // Validate token contains room access for this specific room
      if (user?.type === 'room_access' && user?.roomId !== roomId) {
        client.emit(WS_EVENTS.ERROR, { 
          message: `Token is for room ${user.roomId}, cannot access room ${roomId}` 
        });
        return;
      }

      // Join the room using consistent namespace format
      const roomName = `room:${roomId}`;
      await client.join(roomName);
      
      this.logger.log(`🏠 Doctor ${doctorId} (${client.id}) joined ${roomName}`);

      // Get all files in the room (processing, ready, reviewed)
      const files = await this.roomsService.getFilesByRoomId(roomId);
      
      // Emit success response with all files
      client.emit(WS_EVENTS.ROOM_JOINED, {
        roomId,
        doctorId,
        message: `Successfully joined room ${roomId}`,
        files: files.map(file => ({
          id: file._id,
          fileId: String(file._id),
          originalName: file.originalName,
          filename: file.originalName,
          mimeType: file.mimeType,
          size: file.size,
          status: file.status,
          previewUrl: file.previewUrl,
          url: file.previewUrl || `http://localhost:3000/files/${file._id}/view`,
          traceId: file.traceId,
          createdAt: file.createdAt,
          updatedAt: file.updatedAt,
        })),
        totalFiles: files.length,
        timestamp: new Date().toISOString(),
      });
      
      // Notify other clients in the room about new member
      client.to(roomName).emit(WS_EVENTS.MEMBER_JOINED, {
        doctorId,
        clientId: client.id,
        message: `Doctor ${doctorId} joined the room`,
        timestamp: new Date().toISOString(),
      });
      
    } catch (error) {
      this.logger.error(`❌ Error joining room: ${error.message}`);
      client.emit(WS_EVENTS.ERROR, { message: 'Failed to join room' });
    }
  }

  emitFileUploadedEvent(roomId: string, fileId: string, url: string) {
    const roomName = `room:${roomId}`;
    this.server.to(roomName).emit(WS_EVENTS.FILE_UPLOADED, {
      fileId,
      id: fileId,
      url,
      previewUrl: url,
      status: 'ready',
      message: 'File processing completed and ready for review',
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`📤 Emitted file_uploaded to ${roomName} for file ${fileId} (Redis scaled)`);
  }

  emitFileAlreadyReviewed(roomId: string, fileId: string) {
    const roomName = `room:${roomId}`;
    this.server.to(roomName).emit(WS_EVENTS.FILE_ALREADY_REVIEWED, {
      fileId,
      id: fileId,
      message: 'File has already been reviewed',
      status: 'reviewed',
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`ℹ️ Emitted file_already_reviewed to ${roomName} for file ${fileId} (Redis scaled)`);
  }

  emitFileReviewed(roomId: string, fileId: string, review: any) {
    const roomName = `room:${roomId}`;
    this.server.to(roomName).emit(WS_EVENTS.FILE_REVIEWED, {
      fileId,
      id: fileId,
      review,
      status: 'reviewed',
      reviewedBy: review.doctorId,
      message: `File reviewed by ${review.doctorId}`,
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`✅ Emitted file_reviewed to ${roomName} for file ${fileId} by ${review.doctorId} (Redis scaled)`);
  }
}