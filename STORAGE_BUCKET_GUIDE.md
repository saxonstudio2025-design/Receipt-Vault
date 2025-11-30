# Supabase Storage Bucket Guide

This guide explains how to use the private 'receipts' storage bucket for receipt images.

## Overview

The Receipt Vault app uses a **private** Supabase Storage bucket called `receipts` to securely store receipt images. Each user can only access their own images thanks to Row Level Security (RLS) policies.

## Setup

### 1. Run the Storage Migration

The storage bucket is created by running the migration file:

```bash
supabase/migrations/20251129000001_create_receipts_bucket.sql
```

To apply this migration:

1. Go to your Supabase Dashboard → **SQL Editor**
2. Click "New Query"
3. Copy the contents of the migration file
4. Paste and click "Run"

This will:
- ✅ Create the `receipts` bucket (private)
- ✅ Enable Row Level Security on storage.objects
- ✅ Create 3 security policies (INSERT, SELECT, DELETE)

### 2. Verify the Bucket

After running the migration:

1. Go to **Storage** in your Supabase dashboard
2. You should see a bucket named `receipts`
3. Click on it to verify it's set to "Private"

## Security Policies

The migration creates these security policies automatically:

### 1. Upload Policy
```sql
CREATE POLICY "Users can upload their own receipts"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```
**What it does**: Authenticated users can only upload files to their own folder (`/userId/filename.jpg`)

### 2. View Policy
```sql
CREATE POLICY "Users can view their own receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```
**What it does**: Authenticated users can only view images in their own folder

### 3. Delete Policy
```sql
CREATE POLICY "Users can delete their own receipts"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'receipts' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```
**What it does**: Authenticated users can only delete their own images

## File Structure

Images are organized by user ID:

```
receipts/
  ├── abc123-user-id-1/
  │   ├── 1732896000_xyz123.jpg
  │   ├── 1732896100_abc456.jpg
  │   └── 1732896200_def789.png
  └── def456-user-id-2/
      ├── 1732896050_ghi012.jpg
      └── 1732896150_jkl345.jpg
```

**Path format**: `receipts/{userId}/{timestamp}_{random}.{extension}`

This structure ensures:
- ✅ User isolation (no cross-user access)
- ✅ Unique filenames (timestamp + random string)
- ✅ Easy cleanup (delete entire user folder if needed)

## Usage Examples

### 1. Upload a Receipt Image

```typescript
import { uploadReceiptImage } from '@/lib/storage-upload';
import { supabase } from '@/lib/supabase';

async function handleFileUpload(file: File) {
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error('User must be authenticated');
    return;
  }

  // Upload the image
  const result = await uploadReceiptImage(file, user.id);

  if (result.success) {
    console.log('Upload successful!');
    console.log('Image URL:', result.url);
    console.log('Storage path:', result.path);

    // Now you can save this URL to the database
    // createReceipt({ imageUrl: result.url, ... });
  } else {
    console.error('Upload failed:', result.error);
  }
}
```

### 2. Delete a Receipt Image

```typescript
import { deleteReceiptImage } from '@/lib/storage-upload';

async function handleDelete(filePath: string) {
  const success = await deleteReceiptImage(filePath);

  if (success) {
    console.log('Image deleted successfully');
  } else {
    console.error('Failed to delete image');
  }
}

// Example: Delete by path from database
const receipt = await getReceipt(receiptId);
if (receipt.imageUrl) {
  // Extract path from URL
  // URL: https://xxx.supabase.co/storage/v1/object/public/receipts/userId/filename.jpg
  // Path: userId/filename.jpg
  const pathParts = receipt.imageUrl.split('/receipts/')[1];
  await deleteReceiptImage(pathParts);
}
```

### 3. Get a Signed URL (for Private Access)

Since the bucket is private, you need signed URLs to display images:

```typescript
import { getSignedUrl } from '@/lib/storage-upload';

async function displayReceiptImage(filePath: string) {
  const signedUrl = await getSignedUrl(filePath);

  if (signedUrl) {
    // Use this URL in an <img> tag
    // Valid for 1 hour
    return <img src={signedUrl} alt="Receipt" />;
  }
}
```

### 4. Complete Upload Flow

Here's a complete example combining upload with database storage:

```typescript
import { uploadReceiptImage } from '@/lib/storage-upload';
import { createReceipt } from '@/components/data';
import { supabase } from '@/lib/supabase';

async function processReceipt(file: File, extractedData: any) {
  // 1. Get authenticated user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // 2. Upload image to storage
  const uploadResult = await uploadReceiptImage(file, user.id);
  if (!uploadResult.success) {
    throw new Error(`Upload failed: ${uploadResult.error}`);
  }

  // 3. Create database record with image URL
  const receipt = await createReceipt(
    {
      merchantName: extractedData.merchantName,
      purchaseDate: new Date(extractedData.purchaseDate),
      totalAmount: extractedData.totalAmount,
      currency: extractedData.currency,
      returnDeadline: new Date(extractedData.returnDeadline),
      // ... other fields
    },
    user.id,
    uploadResult.url! // Image URL from storage
  );

  console.log('Receipt created:', receipt);
  return receipt;
}
```

## File Validation

The upload utility includes validation:

### File Type Check
```typescript
// Only allows image files
if (!file.type.startsWith('image/')) {
  return { success: false, error: 'File must be an image' };
}
```

### File Size Limit
```typescript
// Max 5MB per image
const maxSize = 5 * 1024 * 1024; // 5MB
if (file.size > maxSize) {
  return { success: false, error: 'File size must be less than 5MB' };
}
```

## Storage Policies in Action

### ✅ Allowed Operations

```typescript
// User ID: abc123

// ✅ Upload to own folder
await supabase.storage
  .from('receipts')
  .upload('abc123/image.jpg', file);

// ✅ View own images
await supabase.storage
  .from('receipts')
  .download('abc123/image.jpg');

// ✅ Delete own images
await supabase.storage
  .from('receipts')
  .remove(['abc123/image.jpg']);
```

### ❌ Blocked Operations

```typescript
// User ID: abc123

// ❌ Cannot upload to another user's folder
await supabase.storage
  .from('receipts')
  .upload('def456/image.jpg', file); // ERROR: Policy violation

// ❌ Cannot view another user's images
await supabase.storage
  .from('receipts')
  .download('def456/image.jpg'); // ERROR: Policy violation

// ❌ Cannot delete another user's images
await supabase.storage
  .from('receipts')
  .remove(['def456/image.jpg']); // ERROR: Policy violation
```

## Troubleshooting

### "new row violates row-level security policy"

**Cause**: Trying to upload to wrong folder or not authenticated

**Solution**:
1. Verify user is authenticated: `const { data: { user } } = await supabase.auth.getUser()`
2. Ensure file path starts with user's ID: `{userId}/filename.jpg`
3. Check the upload helper is being used correctly

### "Storage bucket not found"

**Cause**: Migration not run or bucket deleted

**Solution**:
1. Go to SQL Editor
2. Re-run the migration: `20251129000001_create_receipts_bucket.sql`
3. Verify bucket exists in Storage dashboard

### "Cannot read properties of null"

**Cause**: User not authenticated when uploading

**Solution**:
```typescript
const { data: { user } } = await supabase.auth.getUser();
if (!user) {
  console.error('Please sign in first');
  return;
}
```

### Images not displaying

**Cause**: Using public URL for private bucket

**Solution**: Use signed URLs for private buckets
```typescript
// ❌ Wrong (for private bucket)
<img src={receipt.imageUrl} />

// ✅ Correct (for private bucket)
const signedUrl = await getSignedUrl(filePath);
<img src={signedUrl} />
```

## Migrating from Public Bucket

If you previously used a public bucket, here's how to migrate:

### Option 1: Keep Using Public URLs

Change the bucket to public:
```sql
UPDATE storage.buckets
SET public = true
WHERE id = 'receipts';
```

### Option 2: Migrate to Private with Signed URLs

Update your image display code to use signed URLs:

```typescript
// Before (public bucket)
<img src={receipt.imageUrl} alt="Receipt" />

// After (private bucket)
const [imageUrl, setImageUrl] = useState<string | null>(null);

useEffect(() => {
  async function loadImage() {
    const path = extractPathFromUrl(receipt.imageUrl);
    const signed = await getSignedUrl(path);
    setImageUrl(signed);
  }
  loadImage();
}, [receipt.imageUrl]);

return imageUrl ? <img src={imageUrl} alt="Receipt" /> : <Spinner />;
```

## Best Practices

### 1. Always Validate File Size
```typescript
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
if (file.size > MAX_FILE_SIZE) {
  alert('File too large. Max 5MB.');
  return;
}
```

### 2. Generate Unique Filenames
```typescript
// ✅ Good (unique)
const filename = `${Date.now()}_${Math.random().toString(36)}.jpg`;

// ❌ Bad (can collide)
const filename = file.name;
```

### 3. Clean Up on Delete
```typescript
async function deleteReceipt(id: string) {
  const receipt = await getReceipt(id);

  // 1. Delete from storage first
  const path = extractPathFromUrl(receipt.imageUrl);
  await deleteReceiptImage(path);

  // 2. Then delete database record
  await deleteReceiptFromDB(id);
}
```

### 4. Handle Upload Errors Gracefully
```typescript
const result = await uploadReceiptImage(file, userId);
if (!result.success) {
  // Show user-friendly error
  setError(result.error || 'Upload failed');
  return;
}
```

## API Reference

### `uploadReceiptImage(file, userId)`

Uploads an image to the receipts bucket.

**Parameters:**
- `file: File` - The image file to upload
- `userId: string` - The authenticated user's ID

**Returns:** `Promise<UploadResult>`
```typescript
interface UploadResult {
  success: boolean;
  url?: string;        // Public URL to the uploaded file
  path?: string;       // Storage path (userId/filename.jpg)
  error?: string;      // Error message if failed
}
```

### `deleteReceiptImage(filePath)`

Deletes an image from storage.

**Parameters:**
- `filePath: string` - The storage path (e.g., "userId/filename.jpg")

**Returns:** `Promise<boolean>` - True if successful

### `getSignedUrl(filePath)`

Creates a temporary signed URL for private file access.

**Parameters:**
- `filePath: string` - The storage path

**Returns:** `Promise<string | null>` - Signed URL valid for 1 hour

## Summary

✅ **Private bucket** for security
✅ **User-scoped policies** - Users can only access their own images
✅ **Helper utilities** in `src/lib/storage-upload.ts`
✅ **File validation** - Type and size checks
✅ **Unique filenames** - Timestamp + random string
✅ **Easy cleanup** - Organized by user ID

The storage bucket is now fully configured and ready to use! 🎉
