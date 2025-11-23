import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { StripeService } from '../stripe/stripe.service';
import { UsersService } from '../users/users.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus, Prisma } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly stripeService: StripeService,
    private readonly usersService: UsersService
  ) {}

  async create(createOrderDto: CreateOrderDto) {
    const {
      email,
      customerName,
      customerImage,
      items,
      totalAmountCents,
      paymentMethodId,
      placeId,
      formattedAddress,
      lat,
      lng
    } = createOrderDto;

    const calculatedTotal = items.reduce(
      (sum, it) => sum + it.quantity * it.unitPriceCents,
      0
    );
    if (calculatedTotal !== totalAmountCents) {
      throw new BadRequestException('Total amount mismatch');
    }

    const user = await this.usersService.upsertByEmail({
      email,
      name: customerName,
      image: customerImage
    });

    const paymentIntent =
      await this.stripeService.createAndConfirmPaymentIntent({
        amountCents: totalAmountCents,
        paymentMethodId,
        receiptEmail: email
      });

    const status =
      paymentIntent.status === 'succeeded'
        ? OrderStatus.PAID
        : OrderStatus.PENDING;

    const order = await this.prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          userId: user.id,
          totalAmountCents,
          status,
          paymentIntentId: paymentIntent.id,
          placeId,
          formattedAddress,
          lat,
          lng,
          items: {
            create: items.map((it) => ({
              productId: it.productId ?? null,
              name: it.name,
              quantity: it.quantity,
              unitPriceCents: it.unitPriceCents
            }))
          }
        },
        include: { items: true, user: true }
      });

      return createdOrder;
    });

    await this.cache.clearOrderListCache();

    return order;
  }

  async findAll(params: { search?: string; page?: number; pageSize?: number }) {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;
    const search = (params.search ?? '').trim();

    const cached = await this.cache.getCachedList(search, page);
    if (cached) return cached;

    /* const where = search
      ? {
          OR: [
            {
              user: {
                email: { contains: search, mode: 'insensitive' }
              }
            },
            {
              formattedAddress: { contains: search, mode: 'insensitive' }
            }
          ]
        }
      : {}; */
	  
	 const where: Prisma.OrderWhereInput = search
		  ? {
			  OR: [
				{
				  user: {
					is: {
					  email: { contains: search, mode: 'insensitive' }
					}
				  }
				},
				{
				  formattedAddress: { contains: search, mode: 'insensitive' }
				}
			  ]
			}
		  : {};



    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { user: true, items: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.order.count({ where })
    ]);

    const result = {
      data,
      total,
      page,
      pageSize
    };

    await this.cache.setCachedList(search, page, result);
    return result;
  }
}
