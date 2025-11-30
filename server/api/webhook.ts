import { type Request, type Response } from 'express';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// Server-side environment variables
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Initialize Stripe
const stripe = new Stripe(STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-11-17.clover',
});

// Initialize Supabase
const supabase = createClient(
  SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE_KEY || ''
);

/**
 * Stripe Webhook Handler
 *
 * This endpoint handles webhook events from Stripe.
 * Use it to automatically update user Pro status after successful payment.
 *
 * IMPORTANT: For this endpoint to work:
 * 1. Register the webhook URL in Stripe Dashboard: https://dashboard.stripe.com/webhooks
 * 2. Set STRIPE_WEBHOOK_SECRET in your environment variables
 * 3. Use raw body parser (see server/index.ts for setup)
 */
export async function handleWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'];

  if (!sig || !STRIPE_WEBHOOK_SECRET) {
    return res.status(400).json({ error: 'Missing signature or webhook secret' });
  }

  let event: Stripe.Event;

  try {
    // Verify the webhook signature
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('⚠️ Webhook signature verification failed:', err);
    return res.status(400).json({ error: 'Invalid signature' });
  }

  console.log(`📨 Webhook received: ${event.type}`);

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      await handleCheckoutSuccess(session);
      break;
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionUpdate(subscription);
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionCancellation(subscription);
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice;
      console.log(`✅ Payment succeeded for invoice: ${invoice.id}`);
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      console.log(`❌ Payment failed for invoice: ${invoice.id}`);
      break;
    }

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  // Return 200 to acknowledge receipt
  res.json({ received: true });
}

/**
 * Handle successful checkout session
 */
async function handleCheckoutSuccess(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;

  if (!userId) {
    console.error('❌ No userId in session metadata');
    return;
  }

  console.log(`✅ Checkout completed for user: ${userId}`);

  try {
    // Update user to Pro status in auth.users table
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      user_metadata: {
        is_pro: true,
        stripe_customer_id: session.customer,
        subscription_id: session.subscription,
        upgraded_at: new Date().toISOString(),
      },
    });

    if (error) {
      console.error('Failed to update user:', error);
      return;
    }

    console.log(`🎉 User ${userId} upgraded to Pro!`);

    // Optional: Send welcome email, trigger analytics, etc.
    // await sendWelcomeEmail(userId);

  } catch (error) {
    console.error('Error in handleCheckoutSuccess:', error);
  }
}

/**
 * Handle subscription updates (e.g., plan changes)
 */
async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;

  console.log(`📝 Subscription updated: ${subscription.id}`);

  // You can query Supabase to find the user by stripe_customer_id
  // and update their subscription status accordingly
}

/**
 * Handle subscription cancellation
 */
async function handleSubscriptionCancellation(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;

  console.log(`❌ Subscription cancelled: ${subscription.id}`);

  try {
    // Find user by stripe_customer_id
    const { data: users } = await supabase
      .from('users')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .single();

    if (!users) {
      console.error('User not found for customer:', customerId);
      return;
    }

    // Downgrade user to free tier
    const { error } = await supabase.auth.admin.updateUserById(users.id, {
      user_metadata: {
        is_pro: false,
        subscription_cancelled_at: new Date().toISOString(),
      },
    });

    if (error) {
      console.error('Failed to downgrade user:', error);
      return;
    }

    console.log(`User ${users.id} downgraded to free tier`);

  } catch (error) {
    console.error('Error in handleSubscriptionCancellation:', error);
  }
}
