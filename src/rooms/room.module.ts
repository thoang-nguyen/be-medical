// rooms/rooms.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BullModule } from '@nestjs/bull';
import { RoomsService } from './room.service';
import { RoomsController } from './room.controller';
import { FilesController } from './controllers/files.controller';
import { TraceController } from './controllers/trace.controller';
import { UploadFile, UploadFileSchema } from './schemas/upload-file.entity';
import { FileReview, FileReviewSchema } from './schemas/file-review.entity';
import { FileProcessor } from './file.processor';
import { TraceService } from './trace.service';
import { MyGateway } from 'src/gateway/gateway.gateway';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: UploadFile.name, schema: UploadFileSchema },
      { name: FileReview.name, schema: FileReviewSchema },
    ]),
    BullModule.registerQueue({ name: 'file-queue' }),
    AuthModule,
    ClientsModule.register([
      {
        name: 'NATS_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: ['nats://localhost:4222'], // Đổi NATS URL nếu cần
        },
      },
    ]),
  ],
  controllers: [RoomsController, FilesController, TraceController],
  providers: [RoomsService, FileProcessor, TraceService, MyGateway],
})
export class RoomsModule {}
