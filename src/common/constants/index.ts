// Application Constants

export const FILE_STATUS = {
  UPLOADING: 'uploading',
  PROCESSING: 'processing', 
  READY: 'ready',
  REVIEWED: 'reviewed'
} as const;

export const WS_EVENTS = {
  JOIN_ROOM: 'join_room',
  ROOM_JOINED: 'room_joined',
  FILE_UPLOADED: 'file_uploaded',
  FILE_REVIEWED: 'file_reviewed',
  FILE_ALREADY_REVIEWED: 'file_already_reviewed',
  MEMBER_JOINED: 'member_joined',
  ERROR: 'error'
} as const;

export const DEFAULT_CONFIG = {
  JWT_EXPIRES_IN: '24h',
  UPLOAD_DIR: 'uploads',
  MAX_FILE_SIZE: 10485760, // 10MB
  WS_CORS_ORIGIN: '*',
  API_PREFIX: 'api',
  SWAGGER_TITLE: 'Medical BE API',
  SWAGGER_DESCRIPTION: 'API documentation for Medical Backend with file management and real-time collaboration',
  SWAGGER_VERSION: '1.0'
} as const;

export const REDIS_CONFIG = {
  DEFAULT_URL: 'redis://localhost:6379',
  DEFAULT_HOST: 'localhost',
  DEFAULT_PORT: 6379
} as const;

export const MONGO_CONFIG = {
  DEFAULT_URI: 'mongodb://localhost:27017/medical',
  DEFAULT_HOST: 'localhost',
  DEFAULT_PORT: 27017,
  DEFAULT_DATABASE: 'medical'
} as const;

export const NATS_CONFIG = {
  DEFAULT_URL: 'nats://localhost:4222',
  DEFAULT_HOST: 'localhost',
  DEFAULT_PORT: 4222
} as const;

export type FileStatus = typeof FILE_STATUS[keyof typeof FILE_STATUS];
export type WSEvents = typeof WS_EVENTS[keyof typeof WS_EVENTS];