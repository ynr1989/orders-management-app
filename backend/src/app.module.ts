import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { OrdersModule } from './orders/orders.module';
import { CacheModule } from './cache/cache.module';
import { GoogleModule } from './google/google.module';
import { StripeModule } from './stripe/stripe.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CacheModule,
    GoogleModule,
    StripeModule,
    UsersModule,
    OrdersModule
  ]
})
export class AppModule {}
