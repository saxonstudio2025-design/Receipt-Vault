# Supabase Database Setup Guide

This guide will help you set up the Supabase database for your Receipt Vault application.

## Quick Start

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Fill in the project details:
   - **Name**: Receipt Vault (or your preferred name)
   - **Database Password**: Choose a strong password (save this!)
   - **Region**: Choose the region closest to you
4. Click "Create new project" and wait for setup to complete (~2 minutes)

### 2. Run the Database Migrations

**Important**: Run both migration files in order:

#### Migration 1: Create Receipts Table

1. In your Supabase dashboard, go to **SQL Editor** (in the left sidebar)
2. Click "New Query"
3. Copy the contents of `supabase/migrations/20251129000000_create_receipts_table.sql`
4. Paste into the SQL editor
5. Click "Run" to execute the migration
6. You should see a success message

#### Migration 2: Create Storage Bucket

1. Click "New Query" again
2. Copy the contents of `supabase/migrations/20251129000001_create_receipts_bucket.sql`
3. Paste into the SQL editor
4. Click "Run" to execute the migration
5. You should see a success message

This creates a **private** storage bucket called 'receipts' with proper security policies.

### 3. Get Your API Credentials

1. In your Supabase dashboard, go to **Settings** → **API**
2. Find these two values:
   - **Project URL**: Something like `https://xxxxx.supabase.co`
   - **anon/public key**: A long string starting with `eyJ...`

### 4. Configure Your Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Supabase credentials:
   ```bash
   # Supabase Configuration
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbG...your-anon-key

   # OpenAI (optional, for GPT-4 Vision OCR)
   VITE_OPENAI_API_KEY=sk-your-key-here
   ```

3. Save the file

### 5. Set Up Authentication (Important!)

The database schema uses Row Level Security (RLS) which requires authenticated users. You have two options:

#### Option A: Enable Email Authentication (Recommended)

1. In Supabase dashboard, go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Optionally disable "Confirm email" for easier testing
4. Add authentication to your app (see "Adding Authentication" section below)

#### Option B: Disable RLS for Testing (NOT for production!)

If you just want to test the database without auth:

1. Go to **SQL Editor**
2. Run this command:
   ```sql
   ALTER TABLE public.receipts DISABLE ROW LEVEL SECURITY;
   ```
3. **WARNING**: This allows anyone to access all receipts! Only use for local testing.

## Database Schema Overview

The `receipts` table has the following structure:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key (auto-generated) |
| `created_at` | TIMESTAMP | When the receipt was created |
| `user_id` | UUID | Links to authenticated user |
| `image_url` | TEXT | URL to receipt image in Supabase Storage |
| `merchant_name` | TEXT | Name of the store |
| `purchase_date` | DATE | When the purchase was made |
| `total_amount` | NUMERIC | Total price (e.g., 149.99) |
| `currency` | TEXT | Currency code (USD, GBP, etc.) |
| `return_deadline` | DATE | Last day to return items |
| `warranty_expiry` | DATE | When warranty expires |
| `return_window_days` | INT | Number of days to return |
| `suggested_return_url` | TEXT | Store's return policy URL |
| `status` | TEXT | Processing status: processing, completed, manual_review |
| `lifecycle_status` | TEXT | Return status: active, returned, expired, archived |
| `ai_analysis_raw` | JSONB | Full OCR extraction data |

## Using the Data Layer

The application provides a complete data access layer in `src/components/data/`. **DO NOT modify these files** - they are designed to be used as-is.

### Example Usage

```typescript
import {
  getReceipts,
  createReceipt,
  updateReceipt,
  deleteReceipt,
  markAsReturned,
  archiveReceipt,
} from '@/components/data';

// Get all receipts for current user
const receipts = await getReceipts();

// Create a new receipt
const newReceipt = await createReceipt(
  {
    merchantName: 'Target',
    purchaseDate: new Date('2025-11-15'),
    totalAmount: 149.47,
    currency: 'USD',
    returnDeadline: new Date('2026-02-27'),
  },
  userId,
  imageUrl
);

// Mark as returned
await markAsReturned(receiptId);

// Archive a receipt
await archiveReceipt(receiptId);
```

## Storage Bucket Details

The `receipts` storage bucket is created automatically by running the second migration file (`20251129000001_create_receipts_bucket.sql`).

### Bucket Configuration

- **Name**: `receipts`
- **Access**: Private (not publicly accessible)
- **Security**: Row Level Security enabled with user-scoped policies

### Storage Security Policies

The migration automatically creates these policies:

1. **Upload**: Users can only upload images to their own folder (`/{user_id}/`)
2. **View**: Users can only view their own images
3. **Update**: Users can update their own images
4. **Delete**: Users can delete their own images

### File Structure

Receipt images should be organized by user ID:
```
receipts/
  ├── {user_id_1}/
  │   ├── receipt_001.jpg
  │   └── receipt_002.jpg
  └── {user_id_2}/
      └── receipt_001.jpg
```

This structure ensures users can only access their own receipt images.

## Adding Authentication to Your App

You'll need to add authentication before users can create receipts. Here's a basic example:

```typescript
import { supabase } from '@/lib/supabase';

// Sign up
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'secure-password',
});

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'secure-password',
});

// Get current user
const { data: { user } } = await supabase.auth.getUser();

// Sign out
await supabase.auth.signOut();
```

## Troubleshooting

### "Supabase not configured" warnings

- Check that `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env`
- Make sure you restart your dev server after changing `.env`

### "No data returned" errors

- Check that Row Level Security is properly configured
- Make sure you're authenticated when creating/reading receipts
- Verify the user_id matches the authenticated user

### "relation does not exist" errors

- Make sure you ran the migration SQL
- Check that the table was created in the `public` schema
- Verify in Supabase dashboard → **Table Editor**

### TypeScript errors

- Run `npm run check:safe` to see all type errors
- Make sure you're importing types from `@/lib/types`
- Use the data layer functions from `@/components/data`

## Migration from localStorage

If you have existing localStorage data, you can migrate it:

```typescript
import { getReceipts as getLocalReceipts } from '@/lib/storage';
import { createReceipt } from '@/components/data';
import { supabase } from '@/lib/supabase';

async function migrateData() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error('Must be authenticated to migrate');
    return;
  }

  const localReceipts = getLocalReceipts();

  for (const receipt of localReceipts) {
    await createReceipt(
      {
        merchantName: receipt.merchantName,
        purchaseDate: receipt.purchaseDate,
        totalAmount: receipt.totalAmount,
        currency: receipt.currency,
        returnDeadline: receipt.returnDeadline,
        // ... other fields
      },
      user.id,
      receipt.imageUrl || 'https://placeholder.com/receipt.jpg'
    );
  }
}
```

## Next Steps

1. Set up authentication in your app
2. Configure Supabase Storage for receipt images
3. Test creating receipts with the data layer
4. Integrate OCR extraction to auto-populate fields
5. Deploy to production!

## Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Storage](https://supabase.com/docs/guides/storage)
