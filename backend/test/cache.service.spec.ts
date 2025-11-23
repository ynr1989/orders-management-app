import { CacheService } from '../src/cache/cache.service';
import Redis from 'ioredis';

jest.mock('ioredis');

describe('CacheService', () => {
  let service: CacheService;

  beforeEach(() => {
    (Redis as unknown as jest.Mock).mockImplementation(() => ({
      get: jest.fn(),
      set: jest.fn(),
      keys: jest.fn().mockResolvedValue(['orders:list:|1']),
      del: jest.fn(),
      quit: jest.fn()
    }));
    service = new CacheService();
    service.onModuleInit();
  });

  it('builds deterministic keys', () => {
    const k1 = service.getKey('', 1);
    const k2 = service.getKey('', 1);
    expect(k1).toBe(k2);
    expect(k1).toBe('orders:list:|1');
  });

  it('clears order list cache', async () => {
    const anyService = service as any;
    const delSpy = jest.spyOn(anyService.client, 'del');
    await service.clearOrderListCache();
    expect(delSpy).toHaveBeenCalledWith(['orders:list:|1']);
  });
});
