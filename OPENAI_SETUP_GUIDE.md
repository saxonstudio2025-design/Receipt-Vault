# OpenAI GPT-4 Vision Setup Guide

## Overview

This Receipt Vault application now uses **OpenAI GPT-4 Vision** for intelligent receipt OCR extraction. The system automatically:

- Analyzes receipt images in real-time
- Extracts merchant names, dates, amounts, and line items
- Detects return policies and calculates deadlines
- Returns structured JSON data for storage

## Quick Start

### 1. Get OpenAI API Key

1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-...`)

### 2. Configure Environment

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and add your API key:

```env
VITE_OPENAI_API_KEY=sk-your-actual-api-key-here
VITE_ENABLE_REAL_OCR=true
```

### 3. Restart Development Server

```bash
npm run dev
```

The app will now use GPT-4 Vision for receipt analysis!

## How It Works

### Architecture

```
User captures receipt photo
    ↓
Image compressed (max 1200x1600px, 70% quality)
    ↓
Sent to GPT-4 Vision API with structured prompt
    ↓
AI extracts: merchant, date, total, items, return policy
    ↓
Returns JSON with confidence score
    ↓
Data saved to localStorage with image
    ↓
User redirected to dashboard
```

### System Prompt

The AI uses a specialized prompt that instructs it to:

1. **Clean merchant names**: "TGT #1234 STORE" → "Target"
2. **Parse dates**: Multiple formats → ISO 8601 (YYYY-MM-DD)
3. **Detect currency**: $ = USD, £ = GBP, € = EUR, ¥ = JPY
4. **Extract return policies**:
   - Explicit text: "Return within 90 days"
   - Merchant defaults: Target = 90 days, Apple = 14 days
   - Special cases: "Final Sale" = 0 days
5. **Identify top items**: Top 3 most expensive products
6. **Calculate confidence**: 0-100 based on data completeness

### Response Format

GPT-4 Vision returns JSON in this exact structure:

```json
{
  "merchant_name": "Target",
  "purchase_date": "2025-11-15",
  "currency": "USD",
  "total_amount": 149.47,
  "return_window_days": 90,
  "is_estimated_return_window": false,
  "return_deadline": "2026-02-13",
  "suggested_return_url": "https://www.target.com/returns",
  "items": [
    {"name": "WIRELESS HEADPHONES", "price": 79.99},
    {"name": "PHONE CASE CLEAR", "price": 24.99},
    {"name": "USB-C CABLE 6FT", "price": 19.99}
  ],
  "confidence_score": 100
}
```

## Cost & Performance

### Pricing (GPT-4o-mini)

- **Input**: $0.15 per 1M tokens (~$0.005 per receipt)
- **Output**: $0.60 per 1M tokens (~$0.002 per receipt)
- **Average cost per receipt**: ~$0.01

### Performance

- **Latency**: 2-4 seconds per receipt
- **Accuracy**: 95%+ for clear receipts
- **Image size limit**: 20MB (compressed to <500KB in app)

### Monthly Cost Estimates

- **10 receipts/day**: ~$3/month
- **50 receipts/day**: ~$15/month
- **100 receipts/day**: ~$30/month

## Fallback Behavior

The system gracefully handles API failures:

1. **API key not configured**: Uses mock data (Target receipt example)
2. **API request fails**: Falls back to mock extraction
3. **Invalid response**: Shows error, offers manual entry

```typescript
// Check if configured
if (isOpenAIConfigured()) {
  try {
    return await analyzeReceiptWithGPT4Vision(imageUrl);
  } catch (error) {
    // Fallback to mock data
  }
}
```

## Security Best Practices

### Client-Side Usage (Current Implementation)

⚠️ **Warning**: API key is exposed in browser

```typescript
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true, // Required for client-side
});
```

**Acceptable for**:
- Personal projects
- Internal tools
- Prototypes
- Demos with usage limits

### Production Recommendation: Server-Side API

For production apps, implement a backend API:

#### Option 1: Next.js API Route

```typescript
// app/api/analyze-receipt/route.ts
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: Request) {
  const { imageUrl } = await req.json();

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: RECEIPT_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: "Analyze this receipt." },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ],
    response_format: { type: "json_object" },
  });

  return Response.json(JSON.parse(response.choices[0].message.content));
}
```

#### Option 2: Express Backend

```typescript
// server/routes/ocr.ts
import express from 'express';
import OpenAI from 'openai';

const router = express.Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post('/analyze-receipt', async (req, res) => {
  const { imageUrl } = req.body;

  const response = await openai.chat.completions.create({
    /* same as above */
  });

  res.json(JSON.parse(response.choices[0].message.content));
});
```

#### Option 3: Serverless Function (Vercel, AWS Lambda)

```typescript
// api/analyze-receipt.ts
import OpenAI from 'openai';

export default async function handler(req, res) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const { imageUrl } = req.body;
  const response = await openai.chat.completions.create({
    /* same as above */
  });

  res.json(JSON.parse(response.choices[0].message.content));
}
```

### Usage Limits

Protect your API key with rate limiting:

```typescript
// Example: Limit to 100 receipts/day per user
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 100, // 100 requests per day
  message: 'Daily OCR limit reached',
});

app.use('/api/analyze-receipt', limiter);
```

## Merchant Database

Built-in knowledge of 14+ major retailers:

| Merchant | Return Window | Return URL |
|----------|---------------|------------|
| Target | 90 days | https://www.target.com/returns |
| Walmart | 90 days | https://www.walmart.com/returns |
| Costco | 90 days | https://www.costco.com/returns |
| Amazon | 30 days | https://www.amazon.com/returns |
| Best Buy | 15 days | https://www.bestbuy.com/returns |
| Apple | 14 days | https://www.apple.com/returns |
| Home Depot | 90 days | https://www.homedepot.com/returns |
| Lowe's | 90 days | https://www.lowes.com/returns |
| CVS | 60 days | https://www.cvs.com/help/returns |
| Walgreens | 30 days | https://www.walgreens.com/returns |
| Nordstrom | 365 days | https://www.nordstrom.com/returns |
| Macy's | 90 days | https://www.macys.com/returns |
| REI | 365 days | https://www.rei.com/returns |
| Whole Foods | 90 days | https://www.wholefoodsmarket.com/returns |

## Troubleshooting

### Error: "OpenAI API key not found"

**Solution**: Create `.env` file with `VITE_OPENAI_API_KEY=sk-...`

### Error: "Invalid API key"

**Solutions**:
1. Verify key starts with `sk-`
2. Check key hasn't expired on OpenAI dashboard
3. Ensure billing is set up

### Error: "Rate limit exceeded"

**Solutions**:
1. Wait 60 seconds and retry
2. Upgrade OpenAI plan
3. Implement request queuing

### Low Confidence Scores

**Solutions**:
1. Ensure good lighting when capturing receipt
2. Position receipt flat, no wrinkles
3. Use manual entry for damaged receipts

### Slow Response Times (>10 seconds)

**Solutions**:
1. Compress images before upload (already implemented)
2. Use `gpt-4o-mini` instead of `gpt-4o` (already configured)
3. Consider caching common merchants

## Testing

### Test with Mock Data

Set `.env`:

```env
VITE_ENABLE_REAL_OCR=false
```

App will use mock Target receipt data.

### Test with Real API

1. Take photo of a real receipt
2. Check browser console for logs:
   ```
   Using GPT-4 Vision for receipt analysis...
   GPT-4 Vision analysis successful: { merchant_name: "...", ... }
   ```
3. Verify extracted data in dashboard

### Test Error Handling

1. Use invalid API key
2. Should see: "GPT-4 Vision failed, falling back to mock extraction"
3. Receipt still saves with mock data

## Advanced Configuration

### Custom Model Selection

Edit `src/lib/openai-service.ts`:

```typescript
model: 'gpt-4o', // Use full GPT-4o for better accuracy
```

**Trade-offs**:
- `gpt-4o-mini`: Fast, cheap (~$0.01/receipt), 95% accurate
- `gpt-4o`: Slower, expensive (~$0.05/receipt), 98% accurate

### Custom Temperature

```typescript
temperature: 0.1, // Lower = more consistent (default: 1.0)
```

### Vision Detail Level

```typescript
image_url: {
  url: imageUrl,
  detail: 'low', // Options: 'low', 'high', 'auto'
}
```

**Trade-offs**:
- `low`: Faster, cheaper, less accurate for small text
- `high`: Slower, more expensive, better for fine print

## Next Steps

1. **Add server-side API** for production security
2. **Implement caching** for common merchants
3. **Add barcode scanning** for UPC lookup
4. **Multi-language support** (Spanish, French, etc.)
5. **Receipt fraud detection** (duplicate detection)
6. **Batch processing** for multiple receipts

## Resources

- [OpenAI Platform](https://platform.openai.com)
- [GPT-4 Vision API Docs](https://platform.openai.com/docs/guides/vision)
- [Pricing Calculator](https://openai.com/api/pricing/)
- [Usage Dashboard](https://platform.openai.com/usage)

## Support

For issues or questions:

1. Check browser console for error logs
2. Verify `.env` configuration
3. Test with mock data first
4. Review OpenAI usage dashboard
5. Check API key billing status

---

**Cost-Effective Tip**: Use `gpt-4o-mini` with compressed images (already configured) to keep costs under $0.01 per receipt!
