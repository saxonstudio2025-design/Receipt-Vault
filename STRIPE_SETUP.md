# Stripe Checkout Integration Guide

This guide explains how to set up and use the Stripe checkout integration for upgrading users to Pro.

## 🎯 Overview

The implementation follows the standard Stripe Checkout flow:

1. User clicks "Upgrade to Pro" button
2. Frontend requests a checkout session from your backend API
3. Backend creates a Stripe Checkout Session and returns the URL
4. User is redirected to Stripe's hosted checkout page
5. After payment, user is redirected back to your app

## 📋 Prerequisites

- Stripe account ([Sign up here](https://dashboard.stripe.com/register))
- Supabase project with authentication configured
- Backend server running (Express)

## 🔧 Setup Instructions

### 1. Get Stripe API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
2. Copy your **Secret Key** (starts with `sk_test_` for test mode)
3. Copy your **Publishable Key** (starts with `pk_test_` for test mode)

### 2. Create a Product and Price

1. Go to [Products](https://dashboard.stripe.com/products) in Stripe Dashboard
2. Click **+ Add product**
3. Fill in:
   - **Name**: "Receipt Vault Pro" (or your preferred name)
   - **Description**: "Unlimited receipt scans and premium features"
   - **Pricing**:
     - Select **Recurring**
     - Amount: e.g., $9.99
     - Billing period: Monthly (or your preferred interval)
4. Click **Save product**
5. Copy the **Price ID** (starts with `price_`)

### 3. Configure Environment Variables

Create a `.env` file in your project root (copy from `.env.example`):

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_PRICE_ID=price_your_price_id_here

# Frontend URL (for redirects after payment)
FRONTEND_URL=http://localhost:3000

# Existing Supabase config...
VITE_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 4. Start Your Servers

```bash
# Terminal 1: Start backend server
npm run server

# Terminal 2: Start frontend
npm run dev
```

## 🎨 Usage

### Basic Usage

The `UpgradeButton` component is ready to use anywhere in your app:

```tsx
import { UpgradeButton } from '@/components/UpgradeButton';

function MyComponent() {
  return (
    <UpgradeButton />
  );
}
```

### Custom Styling

```tsx
<UpgradeButton
  variant="outline"
  size="sm"
  className="text-xs"
>
  <Crown className="h-3 w-3 mr-1" />
  Upgrade to Pro
</UpgradeButton>
```

### Using the Hook Directly

For custom implementations:

```tsx
import { useStripeUpgrade } from '@/hooks/use-stripe-upgrade';

function CustomUpgradeFlow() {
  const { handleUpgrade, isLoading, error } = useStripeUpgrade();

  return (
    <button onClick={handleUpgrade} disabled={isLoading}>
      {isLoading ? 'Processing...' : 'Upgrade'}
    </button>
  );
}
```

## 🔄 Payment Flow

### Success Flow

1. User completes payment on Stripe
2. Stripe redirects to: `http://localhost:3000/?upgrade=success`
3. You can check this query parameter to show a success message

### Cancel Flow

1. User cancels on Stripe checkout
2. Stripe redirects to: `http://localhost:3000/?upgrade=cancelled`
3. You can check this query parameter to show appropriate message

### Example: Handling Redirects

```tsx
import { useEffect } from 'react';
import { useSearchParams } from '@tanstack/react-router';
import { toast } from 'sonner';

function App() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.upgrade === 'success') {
      toast.success('Welcome to Pro! 🎉');
    } else if (searchParams.upgrade === 'cancelled') {
      toast.info('Upgrade cancelled. You can try again anytime!');
    }
  }, [searchParams]);

  return <YourApp />;
}
```

## 🔐 Security Notes

1. **Never expose your Secret Key** - Only use it server-side
2. **Validate webhooks** - For production, implement Stripe webhooks to update user status
3. **Use HTTPS** - Required for production Stripe integration

## 🎯 Next Steps

### Setting Up Webhooks (Recommended for Production)

To automatically update user Pro status after payment:

1. Create a webhook endpoint in your backend:
   ```typescript
   app.post('/api/webhook', async (req, res) => {
     const sig = req.headers['stripe-signature'];
     // Verify and handle webhook events
   });
   ```

2. Register webhook in [Stripe Dashboard](https://dashboard.stripe.com/webhooks)

3. Listen for events:
   - `checkout.session.completed` - Payment successful
   - `customer.subscription.deleted` - Subscription cancelled

4. Update user's `is_pro` field in Supabase auth.users table

### Testing

Use Stripe's test cards:
- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- Any future expiry date and any CVC

## 📚 API Reference

### Backend Endpoint

**POST** `/api/checkout`

**Headers:**
```
Authorization: Bearer <supabase_access_token>
Content-Type: application/json
```

**Response:**
```json
{
  "sessionId": "cs_test_...",
  "url": "https://checkout.stripe.com/c/pay/..."
}
```

### Frontend Hook

**useStripeUpgrade()**

Returns:
```typescript
{
  handleUpgrade: () => Promise<void>,
  isLoading: boolean,
  error: string | null
}
```

## 🐛 Troubleshooting

### "Authentication required" error
- Ensure user is logged in to Supabase
- Check Authorization header is being sent

### "Stripe failed to load" error
- Verify `VITE_STRIPE_PUBLISHABLE_KEY` is set
- Check environment variables are properly loaded

### Checkout session creation fails
- Verify `STRIPE_SECRET_KEY` is correct
- Check `STRIPE_PRICE_ID` exists in your Stripe account
- Ensure price is active and recurring

## 📞 Support

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Support](https://support.stripe.com/)
