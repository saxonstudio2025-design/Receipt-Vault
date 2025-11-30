// Database schema status types
export type ReceiptProcessingStatus = 'processing' | 'completed' | 'manual_review';
export type ReceiptLifecycleStatus = 'active' | 'returned' | 'expired' | 'archived';

// Legacy types for backwards compatibility
export type ReceiptStatus = 'active' | 'archived';
export type ItemStatus = 'active' | 'returned' | 'archived';

// Supabase Receipt type (matches database schema)
export interface SupabaseReceipt {
  id: string;
  created_at: string;
  user_id: string;
  image_url: string;
  merchant_name: string | null;
  purchase_date: string | null;
  total_amount: number | null;
  currency: string | null;
  return_deadline: string | null;
  warranty_expiry: string | null;
  return_window_days: number | null;
  suggested_return_url: string | null;
  status: ReceiptProcessingStatus;
  lifecycle_status: ReceiptLifecycleStatus;
  ai_analysis_raw: OCRExtractionResult | null;
}

// Application Receipt type (for UI components)
export interface Receipt {
  id: string;
  merchantName: string;
  purchaseDate: Date;
  totalAmount: number;
  currency?: string;
  returnWindowDays?: number;
  isEstimatedReturnWindow?: boolean;
  returnDeadline?: Date;
  warrantyExpiry?: Date;
  suggestedReturnUrl?: string;
  imageUrl?: string;
  status: ReceiptStatus;
  lifecycleStatus?: ReceiptLifecycleStatus;
  userId?: string;
  createdAt: Date;
  aiAnalysisRaw?: OCRExtractionResult;
}

// Legacy ReceiptItem type (for backwards compatibility with localStorage)
export interface ReceiptItem {
  id: string;
  receiptId: string;
  productName: string;
  price: number;
  imageUrl?: string;
  returnDeadline: Date;
  warrantyExpiry?: Date;
  status: ItemStatus;
  createdAt: Date;
}

export interface ReceiptWithItems extends Receipt {
  items: ReceiptItem[];
}

// OCR Extraction Types
export interface OCRExtractedItem {
  name: string;
  price: number;
}

export interface OCRExtractionResult {
  merchant_name: string;
  purchase_date: string; // ISO 8601 format
  currency: string;
  total_amount: number;
  return_window_days: number;
  is_estimated_return_window: boolean;
  return_deadline: string; // ISO 8601 format
  suggested_return_url: string;
  items: OCRExtractedItem[];
  confidence_score: number; // 1-100
}
