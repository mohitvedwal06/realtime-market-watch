import { Module } from '@nestjs/common';
import { MarketController } from './market/market.controller.js';
import { MarketService } from './market/market.service.js';

@Module({
  controllers: [MarketController],
  providers: [MarketService],
})
export class AppModule {}
