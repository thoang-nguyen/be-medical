import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class TraceService {
  constructor(
    @Inject('NATS_SERVICE')
    private readonly natsClient: ClientProxy,
  ) {}

  publishTrace(event: string, data: any) {
    const traceEvent = {
      event,
      ...data,
      timestamp: new Date().toISOString(),
    };

    this.natsClient.emit(event, traceEvent);
  }

  // Specific trace methods
  traceFileUploaded(fileId: string, roomId: string, traceId: string, doctorId?: string) {
    this.publishTrace('trace.file.uploaded', {
      fileId,
      roomId,
      traceId,
      doctorId,
    });
  }

  traceFileProcessed(fileId: string, roomId: string, traceId: string) {
    this.publishTrace('trace.file.processed', {
      fileId,
      roomId,
      traceId,
      status: 'processed',
    });
  }

  traceFileReviewed(fileId: string, roomId: string, traceId: string, doctorId: string) {
    this.publishTrace('trace.file.reviewed', {
      fileId,
      roomId,
      traceId,
      doctorId,
    });
  }

  traceFileViewed(fileId: string, roomId: string, traceId?: string, doctorId?: string) {
    this.publishTrace('trace.file.viewed', {
      fileId,
      roomId,
      traceId,
      doctorId,
    });
  }

  traceRoomJoined(roomId: string, doctorId?: string) {
    this.publishTrace('trace.room.joined', {
      roomId,
      doctorId,
    });
  }
}