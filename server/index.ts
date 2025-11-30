import express, { type Request, type Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { analyzeReceipt } from './api/analyze';
import { createCheckoutSession } from './api/checkout';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Support large base64 images

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Receipt analysis endpoint
app.post('/api/analyze', analyzeReceipt);

// Stripe checkout endpoint
app.post('/api/checkout', createCheckoutSession);

// Stripe webhook endpoint (for production)
// IMPORTANT: Webhooks require raw body parser - see webhook.ts for implementation details
// Uncomment and configure when ready to handle Stripe webhooks:
// import { handleWebhook } from './api/webhook';
// app.post('/api/webhook', express.raw({ type: 'application/json' }), handleWebhook);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📸 Receipt Analysis API ready`);
});
