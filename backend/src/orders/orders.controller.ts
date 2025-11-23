import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('page') page?: string
  ) {
    const numericPage = page ? parseInt(page, 10) : 1;
    return this.ordersService.findAll({
      search,
      page: Number.isNaN(numericPage) ? 1 : numericPage
    });
  }
}
