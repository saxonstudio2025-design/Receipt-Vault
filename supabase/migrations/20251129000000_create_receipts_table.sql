-- Receipt Vault Database Schema
-- This migration creates the main receipts table with RLS policies

-- 1. Create the main receipts table
CREATE TABLE public.receipts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,

  -- Links this receipt to a specific logged-in user
  user_id UUID REFERENCES auth.users NOT NULL,

  -- The link to the image in Supabase Storage
  image_url TEXT NOT NULL,

  -- CORE EXTRACTED DATA (Matches your AI JSON)
  merchant_name TEXT,
  purchase_date DATE,
  total_amount NUMERIC(10,2), -- Handles money safely (e.g., 99.99)
  currency TEXT DEFAULT 'USD',

  -- LOGIC FIELDS (For your Dashboard Alerts)
  return_deadline DATE,
  warranty_expiry DATE,
  return_window_days INT,
  suggested_return_url TEXT,

  -- STATUS TRACKING
  -- 'processing': Image uploaded, waiting for AI
  -- 'completed': AI finished
  -- 'manual_review': AI failed, needs user edit
  status TEXT DEFAULT 'processing',

  -- RETURN LIFECYCLE
  -- 'active': Inside return window
  -- 'returned': User marked as returned
  -- 'expired': Return window passed
  -- 'archived': User hid it
  lifecycle_status TEXT DEFAULT 'active',

  -- RAW DATA DUMP
  -- We store the full AI JSON response here just in case you need
  -- data later that you didn't create a column for (like specific items)
  ai_analysis_raw JSONB
);

-- 2. Enable Row Level Security (RLS)
-- This is CRITICAL. Without this, anyone could query everyone's receipts.
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

-- 3. Create Security Policies
-- Policy: Users can only see their own receipts
CREATE POLICY "Users can view their own receipts"
ON public.receipts FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Users can insert their own receipts
CREATE POLICY "Users can insert their own receipts"
ON public.receipts FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own receipts (e.g., mark as returned)
CREATE POLICY "Users can update their own receipts"
ON public.receipts FOR UPDATE
USING (auth.uid() = user_id);

-- Policy: Users can delete their own receipts
CREATE POLICY "Users can delete their own receipts"
ON public.receipts FOR DELETE
USING (auth.uid() = user_id);

-- 4. Create an Index for speed
-- This makes the dashboard load fast when sorting by "Expiring Soon"
CREATE INDEX idx_return_deadline ON public.receipts (user_id, return_deadline);

-- 5. Create an Index for lifecycle status queries
CREATE INDEX idx_lifecycle_status ON public.receipts (user_id, lifecycle_status);
