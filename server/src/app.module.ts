import { Module } from '@nestjs/common';
import { MarketController } from './market/market.controller.js';
import { MarketGateway } from './market/market.gateway.js';
import { MarketService } from './market/market.service.js';

@Module({
  controllers: [MarketController],
  providers: [MarketService, MarketGateway],
})
export class AppModule {}
