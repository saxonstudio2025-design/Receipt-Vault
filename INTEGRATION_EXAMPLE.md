# Integration Example: Using Supabase with Receipt Scanning

This document shows how to integrate the Supabase data layer with your existing receipt scanning functionality.

## Current Flow (localStorage)

```
User scans receipt → OCR extraction → Save to localStorage → Display in UI
```

## New Flow (Supabase)

```
User scans receipt → OCR extraction → Upload image → Save to Supabase → Display in UI
                                         ↓
                                   Supabase Storage
```

---

## Example: Updating `src/routes/scan.tsx`

### Current Implementation (localStorage)

```typescript
import { saveReceipt, saveItem } from '@/lib/storage';

// In handleScan function
const receipt = {
  id: `receipt-${Date.now()}`,
  merchantName: 'Target',
  purchaseDate: new Date(),
  totalAmount: 149.47,
  // ...
};

saveReceipt(receipt); // Synchronous
navigate({ to: '/' }); // Immediate navigation
```

### New Implementation (Supabase)

```typescript
import { createReceipt } from '@/components/data';
import { supabase } from '@/lib/supabase';
import { useState } from 'react';

function ScanPage() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async (imageFile: File) => {
    try {
      setUploading(true);
      setError(null);

      // 1. Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        throw new Error('Must be logged in to scan receipts');
      }

      // 2. Upload image to Supabase Storage
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(fileName, imageFile);

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // 3. Get public URL for the image
      const { data: { publicUrl } } = supabase.storage
        .from('receipts')
        .getPublicUrl(fileName);

      // 4. Extract data with OCR (existing function)
      const ocrResult = await extractReceiptData(imageDataUrl);

      // 5. Create receipt in database
      const receipt = await createReceipt(
        {
          merchantName: ocrResult.merchant_name,
          purchaseDate: new Date(ocrResult.purchase_date),
          totalAmount: ocrResult.total_amount,
          currency: ocrResult.currency,
          returnDeadline: new Date(ocrResult.return_deadline),
          warrantyExpiry: ocrResult.warranty_expiry
            ? new Date(ocrResult.warranty_expiry)
            : undefined,
          returnWindowDays: ocrResult.return_window_days,
          suggestedReturnUrl: ocrResult.suggested_return_url,
          aiAnalysisRaw: ocrResult, // Store full OCR data
        },
        user.id,
        publicUrl
      );

      // 6. Navigate to success page
      navigate({ to: '/receipt/$receiptId', params: { receiptId: receipt.id } });
    } catch (err) {
      console.error('Scan error:', err);
      setError(err instanceof Error ? err.message : 'Failed to process receipt');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      {/* Show loading state */}
      {uploading && <LoadingSpinner message="Processing receipt..." />}

      {/* Show error */}
      {error && <ErrorAlert message={error} />}

      {/* Camera component */}
      <Camera onCapture={handleScan} disabled={uploading} />
    </div>
  );
}
```

---

## Example: Updating Dashboard (`src/routes/index.tsx`)

### Current Implementation (localStorage)

```typescript
import { getExpiringItems, getTotalSavings } from '@/lib/storage';
import { useEffect, useState } from 'react';

function Dashboard() {
  const [expiringItems, setExpiringItems] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);

  useEffect(() => {
    // Synchronous
    setExpiringItems(getExpiringItems());
    setTotalSavings(getTotalSavings());
  }, []);

  // ...
}
```

### New Implementation (Supabase)

```typescript
import { getExpiringReceipts, getTotalSavings } from '@/components/data';
import { useEffect, useState } from 'react';

function Dashboard() {
  const [expiringReceipts, setExpiringReceipts] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch data in parallel
        const [receipts, savings] = await Promise.all([
          getExpiringReceipts(7), // Next 7 days
          getTotalSavings(),
        ]);

        setExpiringReceipts(receipts);
        setTotalSavings(savings);
      } catch (err) {
        console.error('Failed to load data:', err);
        setError('Failed to load receipts');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return <ErrorAlert message={error} />;
  }

  return (
    <div>
      <h1>Total Savings: ${totalSavings.toFixed(2)}</h1>
      {expiringReceipts.map(receipt => (
        <ReceiptCard key={receipt.id} receipt={receipt} />
      ))}
    </div>
  );
}
```

---

## Using React Query (Recommended)

For better data fetching with caching, loading states, and automatic refetching:

### Install React Query (Already Installed!)

```bash
# Already in package.json:
# "@tanstack/react-query": "^5.80.3"
```

### Create Receipt Hooks

```typescript
// src/hooks/useReceipts.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getReceipts,
  getReceipt,
  createReceipt,
  updateReceipt,
  deleteReceipt,
  getExpiringReceipts,
  getTotalSavings,
  markAsReturned,
  archiveReceipt,
} from '@/components/data';

// Get all receipts
export function useReceipts() {
  return useQuery({
    queryKey: ['receipts'],
    queryFn: getReceipts,
  });
}

// Get expiring receipts
export function useExpiringReceipts(days = 7) {
  return useQuery({
    queryKey: ['receipts', 'expiring', days],
    queryFn: () => getExpiringReceipts(days),
  });
}

// Get total savings
export function useTotalSavings() {
  return useQuery({
    queryKey: ['savings'],
    queryFn: getTotalSavings,
  });
}

// Create receipt mutation
export function useCreateReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      receiptData,
      userId,
      imageUrl
    }: {
      receiptData: any;
      userId: string;
      imageUrl: string;
    }) => createReceipt(receiptData, userId, imageUrl),
    onSuccess: () => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
      queryClient.invalidateQueries({ queryKey: ['savings'] });
    },
  });
}

// Mark as returned mutation
export function useMarkAsReturned() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAsReturned,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receipts'] });
      queryClient.invalidateQueries({ queryKey: ['savings'] });
    },
  });
}
```

### Use in Components

```typescript
import { useExpiringReceipts, useTotalSavings } from '@/hooks/useReceipts';

function Dashboard() {
  const { data: expiringReceipts, isLoading: loadingReceipts } = useExpiringReceipts(7);
  const { data: totalSavings, isLoading: loadingSavings } = useTotalSavings();

  if (loadingReceipts || loadingSavings) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <h1>Total Savings: ${totalSavings?.toFixed(2) ?? '0.00'}</h1>
      {expiringReceipts?.map(receipt => (
        <ReceiptCard key={receipt.id} receipt={receipt} />
      ))}
    </div>
  );
}
```

```typescript
import { useCreateReceipt } from '@/hooks/useReceipts';
import { supabase } from '@/lib/supabase';

function ScanPage() {
  const createReceipt = useCreateReceipt();

  const handleScan = async (imageFile: File) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Upload image...
    const imageUrl = 'https://...';

    // Extract OCR data...
    const ocrData = await extractReceiptData(imageDataUrl);

    // Create receipt
    createReceipt.mutate(
      {
        receiptData: {
          merchantName: ocrData.merchant_name,
          totalAmount: ocrData.total_amount,
          // ...
        },
        userId: user.id,
        imageUrl,
      },
      {
        onSuccess: (receipt) => {
          navigate({ to: '/receipt/$receiptId', params: { receiptId: receipt.id } });
        },
        onError: (error) => {
          console.error('Failed to create receipt:', error);
        },
      }
    );
  };

  return (
    <div>
      <Camera onCapture={handleScan} disabled={createReceipt.isPending} />
      {createReceipt.isPending && <LoadingSpinner />}
      {createReceipt.isError && <ErrorAlert message="Failed to save receipt" />}
    </div>
  );
}
```

---

## Authentication Integration

### Add Sign In Page

```typescript
// src/routes/login.tsx
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useNavigate } from '@tanstack/react-router';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
    } else {
      navigate({ to: '/' });
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
```

### Protect Routes

```typescript
// src/routes/__root.tsx or individual routes
import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { supabase } from '@/lib/supabase';

function ProtectedRoute({ children }) {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        navigate({ to: '/login' });
      }
    });
  }, [navigate]);

  return children;
}
```

---

## Error Handling Best Practices

```typescript
import { createReceipt } from '@/components/data';
import { supabase } from '@/lib/supabase';

async function saveReceipt(receiptData: any) {
  try {
    // 1. Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError) {
      throw new Error('Authentication failed');
    }

    if (!user) {
      throw new Error('Please sign in to save receipts');
    }

    // 2. Validate data
    if (!receiptData.merchantName) {
      throw new Error('Merchant name is required');
    }

    // 3. Create receipt
    const receipt = await createReceipt(receiptData, user.id, imageUrl);

    return { success: true, receipt };
  } catch (error) {
    console.error('Failed to save receipt:', error);

    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('network')) {
        return { success: false, error: 'Network error. Please check your connection.' };
      }
      return { success: false, error: error.message };
    }

    return { success: false, error: 'An unexpected error occurred' };
  }
}
```

---

## Testing Checklist

- [ ] User can sign up
- [ ] User can sign in
- [ ] User can scan a receipt
- [ ] Receipt is uploaded to Supabase Storage
- [ ] Receipt data is saved to database
- [ ] User can view their receipts
- [ ] User can mark receipt as returned
- [ ] User can archive a receipt
- [ ] Total savings calculates correctly
- [ ] Expiring receipts show correctly
- [ ] User can only see their own receipts
- [ ] User can sign out
- [ ] App handles network errors gracefully

---

## Common Issues & Solutions

### Issue: "Must be logged in"

**Solution**: Add authentication check before database operations

```typescript
const { data: { user } } = await supabase.auth.getUser();
if (!user) {
  // Redirect to login
  navigate({ to: '/login' });
  return;
}
```

### Issue: "Row Level Security policy violation"

**Solution**: Ensure user_id matches authenticated user

```typescript
// ✅ Correct
await createReceipt(data, user.id, imageUrl);

// ❌ Wrong
await createReceipt(data, 'hardcoded-id', imageUrl);
```

### Issue: TypeScript errors

**Solution**: Use the provided TypeScript types

```typescript
import { type Receipt } from '@/lib/types';

const receipt: Receipt = {
  // TypeScript will guide you
};
```

---

## Summary

To integrate Supabase with your Receipt Vault app:

1. ✅ Database is set up (already done!)
2. ✅ Data layer is created (already done!)
3. ⏭️ Add authentication (sign in/sign up)
4. ⏭️ Update components to use async data functions
5. ⏭️ Add loading and error states
6. ⏭️ Test with real data

The foundation is complete - now just connect the UI!
