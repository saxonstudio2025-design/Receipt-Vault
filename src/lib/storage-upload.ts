/**
 * Storage Upload Utilities
 * Helper functions for uploading receipt images to Supabase Storage
 */

import { supabase } from './supabase';

export interface UploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

/**
 * Uploads a receipt image to the private 'receipts' bucket
 *
 * @param file - The image file to upload
 * @param userId - The authenticated user's ID
 * @returns Upload result with public URL if successful
 *
 * @example
 * const result = await uploadReceiptImage(file, userId);
 * if (result.success) {
 *   console.log('Image uploaded:', result.url);
 * }
 */
export async function uploadReceiptImage(
  file: File,
  userId: string
): Promise<UploadResult> {
  try {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      return {
        success: false,
        error: 'File must be an image',
      };
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return {
        success: false,
        error: 'File size must be less than 5MB',
      };
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = file.name.split('.').pop() || 'jpg';
    const filename = `${timestamp}_${randomString}.${extension}`;

    // Upload to user's folder in the receipts bucket
    const filePath = `${userId}/${filename}`;

    const { data, error } = await supabase.storage
      .from('receipts')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error.message,
      };
    }

    // Get the public URL for the uploaded file
    const { data: urlData } = supabase.storage
      .from('receipts')
      .getPublicUrl(filePath);

    return {
      success: true,
      url: urlData.publicUrl,
      path: filePath,
    };
  } catch (error) {
    console.error('Upload exception:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Deletes a receipt image from storage
 *
 * @param filePath - The storage path (e.g., "userId/filename.jpg")
 * @returns Success status
 */
export async function deleteReceiptImage(filePath: string): Promise<boolean> {
  try {
    const { error } = await supabase.storage
      .from('receipts')
      .remove([filePath]);

    if (error) {
      console.error('Delete error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Delete exception:', error);
    return false;
  }
}

/**
 * Gets a signed URL for a private receipt image
 * Valid for 1 hour
 *
 * @param filePath - The storage path
 * @returns Signed URL or null if failed
 */
export async function getSignedUrl(filePath: string): Promise<string | null> {
  try {
    const { data, error } = await supabase.storage
      .from('receipts')
      .createSignedUrl(filePath, 3600); // 1 hour

    if (error) {
      console.error('Signed URL error:', error);
      return null;
    }

    return data.signedUrl;
  } catch (error) {
    console.error('Signed URL exception:', error);
    return null;
  }
}
