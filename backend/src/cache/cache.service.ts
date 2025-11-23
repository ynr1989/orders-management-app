import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis, { Redis as RedisClient } from 'ioredis';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private client!: RedisClient;
  private readonly prefix = 'orders:list:';

  onModuleInit() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.client = new Redis(url);
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  getKey(search: string, page: number) {
    return `${this.prefix}${search || ''}|${page}`;
  }

  async getCachedList(search: string, page: number) {
    const key = this.getKey(search, page);
    const cached = await this.client.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async setCachedList(search: string, page: number, value: unknown) {
    const key = this.getKey(search, page);
    await this.client.set(key, JSON.stringify(value), 'EX', 30);
  }

  async clearOrderListCache() {
    const keys = await this.client.keys(`${this.prefix}*`);
    if (keys.length) {
      await this.client.del(keys);
    }
  }
}
