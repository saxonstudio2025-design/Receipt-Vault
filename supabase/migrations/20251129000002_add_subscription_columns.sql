-- Add subscription tracking columns to auth.users
-- This migration adds columns to track user subscription status and usage

-- Add columns to track subscription status
ALTER TABLE auth.users ADD COLUMN is_pro BOOLEAN DEFAULT false;
ALTER TABLE auth.users ADD COLUMN stripe_customer_id TEXT;
ALTER TABLE auth.users ADD COLUMN scans_this_month INT DEFAULT 0;
