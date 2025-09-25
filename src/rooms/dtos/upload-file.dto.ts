import { IsNumber, IsString } from "class-validator";

export class UploadFileDto {
  @IsString()
  roomId: string;

  @IsString()
  originalName: string;

  @IsString()
  mimeType: string;

  @IsNumber()
  size: number;

  @IsString()
  path: string;

  @IsString()
  traceId: string;
}
