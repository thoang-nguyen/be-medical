import { Process, Processor } from '@nestjs/bull';
import type { Job } from 'bull';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { UploadFile, UploadFileDocument } from './schemas/upload-file.entity';
import { MyGateway } from 'src/gateway/gateway.gateway';
import { TraceService } from './trace.service';

@Processor('file-queue')
export class FileProcessor {
  constructor(
    @InjectModel(UploadFile.name)
    private readonly uploadFileModel: Model<UploadFileDocument>,
    private readonly myGateway: MyGateway,
    @Inject('NATS_SERVICE')
    private readonly natsClient: ClientProxy,
    private readonly traceService: TraceService,
  ) {}

  @Process('file.process')
  async handleFileProcess(job: Job) {
    const { fileId, traceId, filePath } = job.data;

    try {
      // Giả lập preview (delay 3 giây)
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Cập nhật status trong DB với đúng preview URL
      const previewUrl = `http://localhost:3000/files/${fileId}/view`;
      const updatedFile = await this.uploadFileModel.findByIdAndUpdate(
        fileId,
        { status: 'ready', previewUrl },
        { new: true },
      );

      // Thêm kiểm tra null ở đây
      if (!updatedFile) {
        return; // Dừng xử lý nếu không tìm thấy file
      }


      // Sử dụng preview URL đã được thiết lập
      // Emit WebSocket event: file_uploaded
      this.myGateway.emitFileUploadedEvent(updatedFile.roomId, updatedFile.id, previewUrl);

      // Publish NATS: report.file.ready
      this.natsClient.emit('report.file.ready', {
        fileId: updatedFile.id,
        roomId: updatedFile.roomId,
        traceId: updatedFile.traceId,
        previewUrl: previewUrl,
        size: updatedFile.size,
      });

      // Publish trace: trace.file.processed
      this.traceService.traceFileProcessed(updatedFile.id, updatedFile.roomId, updatedFile.traceId);

    } catch (error) {
      // Xử lý lỗi: cập nhật status = failed, gửi thông báo lỗi, v.v.
      // Dù updatedFile có thể null, ta vẫn có fileId từ job để cập nhật trạng thái
      await this.uploadFileModel.findByIdAndUpdate(fileId, { status: 'failed' });
    }
  }
}