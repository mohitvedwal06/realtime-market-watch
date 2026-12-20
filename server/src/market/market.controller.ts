import { Controller, Get } from '@nestjs/common';
import { MarketService } from './market.service.js';

@Controller()
export class MarketController {
  constructor(private market: MarketService) {}

  @Get('stocks')
  getStocks() {
    return this.market
      .getAllStocks()
      .map(({ symbol, name }) => ({ symbol, name }));
  }
}
