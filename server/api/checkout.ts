import { type Request, type Response } from 'express';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// Server-side environment variables
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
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

export async function createCheckoutSession(req: Request, res: Response) {
  try {
    // 1. Verify authentication
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required' });
    }

    // Get the user from the authorization token
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid authentication token' });
    }

    console.log(`💳 Creating checkout session for user: ${user.id}`);

    // 2. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: process.env.STRIPE_PRICE_ID, // You'll set this in environment variables
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/?upgrade=success`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/?upgrade=cancelled`,
      metadata: {
        userId: user.id,
      },
      customer_email: user.email,
    });

    console.log(`✅ Checkout session created: ${session.id}`);

    // Return both sessionId and url for flexibility
    return res.json({
      sessionId: session.id,
      url: session.url
    });

  } catch (error) {
    console.error("❌ Checkout Error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: errorMessage });
  }
}
