import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { WsAdapter } from '@nestjs/platform-ws';
import { AppModule } from './app.module.js';
import { getConfig } from './config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: ['error', 'warn'],
});
app.useWebSocketAdapter(new WsAdapter(app));
app.setGlobalPrefix('api');
app.enableCors();
app.enableShutdownHooks();
// the built client, so production only needs this one port
app.useStaticAssets(join(import.meta.dirname, '../../client/dist'));

const { port } = getConfig();
await app.listen(port);
console.log(`Market Watch server running on http://localhost:${port}`);
