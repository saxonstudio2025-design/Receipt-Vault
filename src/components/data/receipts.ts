/**
 * Data Access Layer for Receipts
 *
 * This module provides CRUD operations for receipts using Supabase.
 * DO NOT MODIFY - Use these functions as-is for all data access.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { type Receipt, type SupabaseReceipt, type OCRExtractionResult } from '@/lib/types';
import { type Json } from '@/lib/database.types';

/**
 * Convert Supabase receipt to application Receipt type
 */
function fromSupabaseReceipt(dbReceipt: SupabaseReceipt): Receipt {
  return {
    id: dbReceipt.id,
    merchantName: dbReceipt.merchant_name || 'Unknown',
    purchaseDate: dbReceipt.purchase_date ? new Date(dbReceipt.purchase_date) : new Date(),
    totalAmount: dbReceipt.total_amount || 0,
    currency: dbReceipt.currency || 'USD',
    returnWindowDays: dbReceipt.return_window_days || undefined,
    returnDeadline: dbReceipt.return_deadline ? new Date(dbReceipt.return_deadline) : undefined,
    warrantyExpiry: dbReceipt.warranty_expiry ? new Date(dbReceipt.warranty_expiry) : undefined,
    suggestedReturnUrl: dbReceipt.suggested_return_url || undefined,
    imageUrl: dbReceipt.image_url,
    status: dbReceipt.lifecycle_status === 'archived' ? 'archived' : 'active',
    lifecycleStatus: dbReceipt.lifecycle_status,
    userId: dbReceipt.user_id,
    createdAt: new Date(dbReceipt.created_at),
    aiAnalysisRaw: dbReceipt.ai_analysis_raw as OCRExtractionResult | undefined,
  };
}

/**
 * Convert application Receipt to Supabase insert format
 */
function toSupabaseInsert(receipt: Partial<Receipt>, userId: string, imageUrl: string) {
  return {
    user_id: userId,
    image_url: imageUrl,
    merchant_name: receipt.merchantName ?? null,
    purchase_date: receipt.purchaseDate?.toISOString().split('T')[0] ?? null,
    total_amount: receipt.totalAmount ?? null,
    currency: receipt.currency ?? 'USD',
    return_deadline: receipt.returnDeadline?.toISOString().split('T')[0] ?? null,
    warranty_expiry: receipt.warrantyExpiry?.toISOString().split('T')[0] ?? null,
    return_window_days: receipt.returnWindowDays ?? null,
    suggested_return_url: receipt.suggestedReturnUrl ?? null,
    status: 'completed' as const,
    lifecycle_status: (receipt.lifecycleStatus ?? 'active') as 'active' | 'returned' | 'expired' | 'archived',
    ai_analysis_raw: receipt.aiAnalysisRaw ? (receipt.aiAnalysisRaw as unknown as Json) : null,
  };
}

/**
 * Get all receipts for the current user
 */
export async function getReceipts(): Promise<Receipt[]> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured');
    return [];
  }

  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching receipts:', error);
    throw error;
  }

  return (data || []).map((item) => fromSupabaseReceipt(item as SupabaseReceipt));
}

/**
 * Get a single receipt by ID
 */
export async function getReceipt(id: string): Promise<Receipt | null> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured');
    return null;
  }

  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching receipt:', error);
    return null;
  }

  return data ? fromSupabaseReceipt(data as SupabaseReceipt) : null;
}

/**
 * Create a new receipt
 */
export async function createReceipt(
  receiptData: Partial<Receipt>,
  userId: string,
  imageUrl: string
): Promise<Receipt> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const insertData = toSupabaseInsert(receiptData, userId, imageUrl);

  const { data, error } = await supabase
    .from('receipts')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error('Error creating receipt:', error);
    throw error;
  }

  if (!data) {
    throw new Error('No data returned from insert');
  }

  return fromSupabaseReceipt(data as SupabaseReceipt);
}

/**
 * Update an existing receipt
 */
export async function updateReceipt(id: string, updates: Partial<Receipt>): Promise<Receipt> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const updateData: Record<string, unknown> = {};

  if (updates.merchantName !== undefined) updateData.merchant_name = updates.merchantName;
  if (updates.purchaseDate !== undefined) updateData.purchase_date = updates.purchaseDate.toISOString().split('T')[0];
  if (updates.totalAmount !== undefined) updateData.total_amount = updates.totalAmount;
  if (updates.currency !== undefined) updateData.currency = updates.currency;
  if (updates.returnDeadline !== undefined) updateData.return_deadline = updates.returnDeadline.toISOString().split('T')[0];
  if (updates.warrantyExpiry !== undefined) updateData.warranty_expiry = updates.warrantyExpiry.toISOString().split('T')[0];
  if (updates.returnWindowDays !== undefined) updateData.return_window_days = updates.returnWindowDays;
  if (updates.suggestedReturnUrl !== undefined) updateData.suggested_return_url = updates.suggestedReturnUrl;
  if (updates.lifecycleStatus !== undefined) updateData.lifecycle_status = updates.lifecycleStatus;
  if (updates.aiAnalysisRaw !== undefined) updateData.ai_analysis_raw = updates.aiAnalysisRaw;

  const { data, error } = await supabase
    .from('receipts')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating receipt:', error);
    throw error;
  }

  if (!data) {
    throw new Error('No data returned from update');
  }

  return fromSupabaseReceipt(data as SupabaseReceipt);
}

/**
 * Delete a receipt
 */
export async function deleteReceipt(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const { error } = await supabase
    .from('receipts')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting receipt:', error);
    throw error;
  }
}

/**
 * Get receipts expiring within the next N days
 */
export async function getExpiringReceipts(daysAhead: number = 7): Promise<Receipt[]> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured');
    return [];
  }

  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);

  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('lifecycle_status', 'active')
    .gte('return_deadline', today.toISOString().split('T')[0])
    .lte('return_deadline', futureDate.toISOString().split('T')[0])
    .order('return_deadline', { ascending: true });

  if (error) {
    console.error('Error fetching expiring receipts:', error);
    return [];
  }

  return (data || []).map(fromSupabaseReceipt);
}

/**
 * Get total savings from returned receipts
 */
export async function getTotalSavings(): Promise<number> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured');
    return 0;
  }

  const { data, error } = await supabase
    .from('receipts')
    .select('total_amount')
    .eq('lifecycle_status', 'returned');

  if (error) {
    console.error('Error calculating savings:', error);
    return 0;
  }

  return (data || []).reduce((sum, receipt) => sum + (receipt.total_amount || 0), 0);
}

/**
 * Mark a receipt as returned
 */
export async function markAsReturned(id: string): Promise<Receipt> {
  return updateReceipt(id, { lifecycleStatus: 'returned' });
}

/**
 * Archive a receipt
 */
export async function archiveReceipt(id: string): Promise<Receipt> {
  return updateReceipt(id, { lifecycleStatus: 'archived', status: 'archived' });
}

/**
 * Get archived receipts
 */
export async function getArchivedReceipts(): Promise<Receipt[]> {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase not configured');
    return [];
  }

  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('lifecycle_status', 'archived')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching archived receipts:', error);
    return [];
  }

  return (data || []).map(fromSupabaseReceipt);
}
