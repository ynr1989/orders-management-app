import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private stripe: Stripe;

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not set');
    }
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2024-06-20' as any
    });
  }

  async createAndConfirmPaymentIntent(params: {
    amountCents: number;
    currency?: string;
    paymentMethodId: string;
    receiptEmail?: string;
  }) {
    const { amountCents, currency = 'usd', paymentMethodId, receiptEmail } = params;

    const intent = await this.stripe.paymentIntents.create({
      amount: amountCents,
      currency,
      payment_method: paymentMethodId,
      confirm: true,
      receipt_email: receiptEmail,
      automatic_payment_methods: { enabled: true }
    });

    return intent;
  }
}
