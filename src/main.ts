// main.ts
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import multipart from '@fastify/multipart';
import { AppModule } from './app.module';
import { join } from 'path';
import fastifyStatic from '@fastify/static';
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { FastifyAdapter as BullBoardFastifyAdapter } from '@bull-board/fastify';
import Queue from 'bull';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  // Enable CORS
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:5173', // Vite dev server
      'http://localhost:3001', // Alternative dev port
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173',
      ...(process.env.WS_CORS_ORIGIN && process.env.WS_CORS_ORIGIN !== '*' ? [process.env.WS_CORS_ORIGIN] : [])
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: [
      'Content-Type', 
      'Authorization', 
      'X-Requested-With',
      'Accept',
      'Origin',
      'Cache-Control',
      'Pragma'
    ],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204
  });

  app.register(multipart, {
    attachFieldsToBody: true, // This is crucial
  });

  // Register static file serving for uploads
  app.register(fastifyStatic, {
    root: join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads'),
    prefix: '/uploads/',
  });

  // Setup BullBoard for queue monitoring
  const fileQueue = new Queue('file-queue', {
    redis: {
      host: process.env.BULL_REDIS_HOST || 'localhost',
      port: parseInt(process.env.BULL_REDIS_PORT || '6379'),
    },
  });

  const serverAdapter = new BullBoardFastifyAdapter();
  serverAdapter.setBasePath(process.env.BULL_BOARD_PATH || '/admin/queues');

  createBullBoard({
    queues: [new BullAdapter(fileQueue)],
    serverAdapter,
  });

  await app.register(serverAdapter.registerPlugin(), {
    prefix: process.env.BULL_BOARD_PATH || '/admin/queues',
    basePath: '/',
  });

  // Setup Swagger documentation
  const config = new DocumentBuilder()
    .setTitle(process.env.SWAGGER_TITLE || 'Medical BE API')
    .setDescription(process.env.SWAGGER_DESCRIPTION || 'API documentation for Medical Backend with file management and real-time collaboration')
    .setVersion(process.env.SWAGGER_VERSION || '1.0')
    .addBearerAuth()
    .addTag('rooms', 'Room and file management operations')
    .addTag('files', 'File operations and review')
    .addTag('auth', 'Authentication operations')
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(process.env.SWAGGER_PATH || 'api', app, document);

  await app.listen(parseInt(process.env.PORT || '3000'), '0.0.0.0');
}
bootstrap();