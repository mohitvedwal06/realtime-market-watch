import { Controller, Get } from '@nestjs/common';
import { getConfig } from '../config.js';
import { MarketGateway } from './market.gateway.js';
import { MarketService } from './market.service.js';

@Controller()
export class MarketController {
  constructor(
    private market: MarketService,
    private gateway: MarketGateway,
  ) {}

  @Get('stocks')
  getStocks() {
    return this.market
      .getAllStocks()
      .map(({ symbol, name }) => ({ symbol, name }));
  }

  @Get('health')
  getHealth() {
    const { stockCount, tickMs } = getConfig();
    return { clients: this.gateway.clientCount, stocks: stockCount, tickMs };
  }
}
