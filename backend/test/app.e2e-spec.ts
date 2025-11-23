import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { StripeService } from '../src/stripe/stripe.service';

describe('Orders (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(StripeService)
      .useValue({
        createAndConfirmPaymentIntent: jest
          .fn()
          .mockResolvedValue({ id: 'pi_test', status: 'succeeded' })
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/orders (POST) creates order', async () => {
    const payload = {
      email: 'test@example.com',
      customerName: 'Test User',
      placeId: 'test-place',
      formattedAddress: '123 Test St',
      lat: 10,
      lng: 10,
      items: [
        {
          name: 'Item 1',
          quantity: 2,
          unitPriceCents: 500
        }
      ],
      totalAmountCents: 1000,
      paymentMethodId: 'pm_test'
    };

    const res = await request(app.getHttpServer())
      .post('/orders')
      .send(payload)
      .expect(201);

    expect(res.body.status).toBe('PAID');
    expect(res.body.items.length).toBe(1);
  });
});
