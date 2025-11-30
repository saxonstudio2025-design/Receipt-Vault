# Storage Bucket Quick Start

## 🎯 What Was Created

A **private** Supabase Storage bucket called `receipts` with full security policies.

## 📋 Setup Steps

### 1. Run the Migration

In Supabase Dashboard → SQL Editor:

```sql
-- Copy and run: supabase/migrations/20251129000001_create_receipts_bucket.sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', false);

-- Plus 3 security policies for authenticated users: INSERT, SELECT, DELETE
```

### 2. Verify

Go to **Storage** → You should see the `receipts` bucket (Private)

## 🚀 Usage

### Upload an Image

```typescript
import { uploadReceiptImage } from '@/lib/storage-upload';
import { supabase } from '@/lib/supabase';

// Get current user
const { data: { user } } = await supabase.auth.getUser();

// Upload
const result = await uploadReceiptImage(file, user.id);

if (result.success) {
  console.log('URL:', result.url);
  console.log('Path:', result.path);
}
```

### Delete an Image

```typescript
import { deleteReceiptImage } from '@/lib/storage-upload';

await deleteReceiptImage('userId/filename.jpg');
```

### Get Signed URL (for displaying private images)

```typescript
import { getSignedUrl } from '@/lib/storage-upload';

const signedUrl = await getSignedUrl('userId/filename.jpg');
// Use in <img src={signedUrl} />
```

## 🔒 Security

- ✅ **Private bucket** - Not publicly accessible
- ✅ **User isolation** - Users can only access their own images
- ✅ **Path-based security** - Images stored in `/userId/` folders
- ✅ **RLS policies** - Automatic enforcement by Supabase

## 📁 File Structure

```
receipts/
  └── {userId}/
      ├── 1732896000_xyz123.jpg
      └── 1732896100_abc456.png
```

## 📚 Full Documentation

- **STORAGE_BUCKET_GUIDE.md** - Complete guide with examples
- **SUPABASE_SETUP.md** - Updated with migration instructions

## ✅ Validation

```bash
npm run check:safe
# ✓ TypeScript: No errors
# ✓ ESLint: No warnings
# ✓ Biome: Passed
```

---

**Status**: ✅ Ready to use!
