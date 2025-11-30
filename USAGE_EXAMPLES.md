# GPT-4 Vision Receipt OCR - Usage Examples

## 🎬 Real-World Scenarios

### Scenario 1: Personal Use (No API Key)

**User Story**: Testing the app without spending money

```bash
# No setup required - just run the app
npm run dev
```

**What happens**:
1. Open `http://localhost:3000/scan`
2. See: "📝 Using mock data (configure OpenAI key for real OCR)"
3. Click "Start Camera" → Grant camera access
4. Position any receipt in frame
5. Click capture button
6. See: "Processing receipt..."
7. Receipt saved with mock Target data
8. Redirected to dashboard showing:
   - Merchant: Target
   - Total: $149.47
   - Return deadline: 90 days from today
   - Items: Wireless Headphones, Phone Case, USB Cable

**Perfect for**:
- UI/UX testing
- Development workflow
- Demo presentations
- Learning the codebase

---

### Scenario 2: Real Receipt Analysis (With API Key)

**User Story**: Scanning a Walmart receipt from today

**Setup**:
```bash
# One-time setup
echo "VITE_OPENAI_API_KEY=sk-proj-abc123..." > .env
npm run dev
```

**Example Receipt**:
```
        WALMART SUPERCENTER
            STORE #5432
        123 MAIN ST, ANYTOWN

COCA-COLA 12PK           $6.98
TIDE DETERGENT 100OZ    $19.97
CHARMIN MEGA ROLL       $24.99
DORITOS NACHO           $4.98
AJAX CLEANER             $2.49

SUBTOTAL                $59.41
TAX (8.25%)             $4.90
TOTAL                   $64.31

VISA ****1234
11/29/2025 3:45 PM

THANK YOU FOR SHOPPING!
RETURN POLICY: 90 DAYS
```

**What happens**:
1. Open `/scan`
2. See: "✨ GPT-4 Vision enabled"
3. Start camera
4. See: "✨ AI-powered extraction"
5. Position receipt in frame
6. Tap capture → Compresses image
7. See: "GPT-4 Vision analyzing..." (2-3 seconds)
8. GPT-4 extracts:
   ```json
   {
     "merchant_name": "Walmart",
     "purchase_date": "2025-11-29",
     "currency": "USD",
     "total_amount": 64.31,
     "return_window_days": 90,
     "is_estimated_return_window": false,
     "return_deadline": "2026-02-27",
     "suggested_return_url": "https://www.walmart.com/returns",
     "items": [
       {"name": "CHARMIN MEGA ROLL", "price": 24.99},
       {"name": "TIDE DETERGENT 100OZ", "price": 19.97},
       {"name": "COCA-COLA 12PK", "price": 6.98}
     ],
     "confidence_score": 100
   }
   ```
9. Dashboard shows:
   - **Merchant**: Walmart
   - **Date**: Nov 29, 2025
   - **Total**: $64.31
   - **Return By**: Feb 27, 2026 (88 days remaining)
   - **Top Items**: Charmin, Tide, Coca-Cola

**Cost**: ~$0.01

**Perfect for**:
- Personal receipt tracking
- Return deadline management
- Warranty tracking
- Expense logging

---

### Scenario 3: Best Buy Electronics (14-Day Return Window)

**Example Receipt**:
```
    BEST BUY STORE #1234
    456 TECH AVE

APPLE AIRPODS PRO 2      $249.99
USB-C CABLE ANKER         $19.99
PHONE CASE OTTERBOX       $39.99

SUBTOTAL                 $309.97
TAX                       $27.90
TOTAL                    $337.87

DATE: 11/28/2025
RETURN WITHIN 15 DAYS
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Best Buy",
  "purchase_date": "2025-11-28",
  "currency": "USD",
  "total_amount": 337.87,
  "return_window_days": 15,
  "is_estimated_return_window": false,
  "return_deadline": "2025-12-13",
  "suggested_return_url": "https://www.bestbuy.com/returns",
  "items": [
    {"name": "APPLE AIRPODS PRO 2", "price": 249.99},
    {"name": "PHONE CASE OTTERBOX", "price": 39.99},
    {"name": "USB-C CABLE ANKER", "price": 19.99}
  ],
  "confidence_score": 100
}
```

**Dashboard Alert**:
```
⚠️ URGENT: Return deadline in 14 days!
Return by: Dec 13, 2025
Merchant: Best Buy
Items: AirPods Pro 2, Otterbox Case
```

**Perfect for**:
- Electronics purchases
- Short return windows
- High-value items

---

### Scenario 4: Costco Receipt (Long Receipt)

**Example Receipt**:
```
COSTCO WHOLESALE
MEMBERSHIP #1234567

KIRKLAND PAPER TOWELS    $19.99
ORGANIC CHICKEN 5LB      $24.99
KIRKLAND OLIVE OIL       $15.99
MIXED NUTS 2LB           $16.99
ROTISSERIE CHICKEN        $4.99
MILK ORGANIC GAL          $5.99
EGGS ORGANIC 24CT         $8.99
BANANAS ORGANIC 3LB       $2.99
AVOCADOS 6CT              $6.99
KIRKLAND BATTERIES       $14.99
...
(20 more items)

SUBTOTAL                $450.23
TAX                      $37.15
TOTAL                   $487.38

11/29/2025
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Costco",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 487.38,
  "return_window_days": 90,
  "is_estimated_return_window": true,
  "return_deadline": "2026-02-27",
  "suggested_return_url": "https://www.costco.com/returns",
  "items": [
    {"name": "ORGANIC CHICKEN 5LB", "price": 24.99},
    {"name": "KIRKLAND PAPER TOWELS", "price": 19.99},
    {"name": "MIXED NUTS 2LB", "price": 16.99}
  ],
  "confidence_score": 95
}
```

**Key Features**:
- Extracts top 3 items (not all 25)
- Focuses on most expensive items
- Handles long receipts efficiently
- Cost still ~$0.01 (not per item)

---

### Scenario 5: International Receipt (UK - Tesco)

**Example Receipt**:
```
        TESCO EXTRA
    LONDON ROAD STORE

MILK SEMI-SKIMMED 2L     £1.25
BREAD WHOLEMEAL          £0.95
EGGS FREE RANGE 6        £2.10
CHICKEN BREAST 500G      £4.50
BROCCOLI                 £1.20

SUBTOTAL                 £10.00
TOTAL                    £10.00

28/11/2025
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Tesco",
  "purchase_date": "2025-11-28",
  "currency": "GBP",
  "total_amount": 10.00,
  "return_window_days": 30,
  "is_estimated_return_window": true,
  "return_deadline": "2025-12-28",
  "suggested_return_url": "https://www.google.com/search?q=Tesco+returns",
  "items": [
    {"name": "CHICKEN BREAST 500G", "price": 4.50},
    {"name": "EGGS FREE RANGE 6", "price": 2.10},
    {"name": "MILK SEMI-SKIMMED 2L", "price": 1.25}
  ],
  "confidence_score": 90
}
```

**Key Features**:
- ✅ Detects £ symbol → GBP currency
- ✅ Parses DD/MM/YYYY format
- ✅ Unknown merchant → 30 days default
- ✅ Generates Google search for return policy

---

### Scenario 6: Final Sale Item (No Returns)

**Example Receipt**:
```
    NORDSTROM RACK
     OUTLET STORE

WINTER COAT - CLEARANCE  $89.99
**FINAL SALE - NO RETURNS**

SUBTOTAL                 $89.99
TAX                       $8.10
TOTAL                    $98.09

11/29/2025
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Nordstrom",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 98.09,
  "return_window_days": 0,
  "is_estimated_return_window": false,
  "return_deadline": "2025-11-29",
  "suggested_return_url": "https://www.nordstrom.com/returns",
  "items": [
    {"name": "WINTER COAT - CLEARANCE", "price": 89.99}
  ],
  "confidence_score": 100
}
```

**Dashboard Shows**:
```
🔒 FINAL SALE - Cannot be returned
Item: Winter Coat
Purchase Date: Nov 29, 2025
```

**Key Features**:
- Detects "FINAL SALE" → 0 days
- Return deadline = purchase date
- UI shows non-returnable status

---

### Scenario 7: Damaged/Faded Receipt (Low Confidence)

**Example Receipt**: Crumpled paper, faded ink
```
[Barely readable text]
...rget... #123
...ireless Head...    $7[?].99
...tal...            $1[?]9.47
...11/2[?]/2025
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Target",
  "purchase_date": "2025-11-15",
  "currency": "USD",
  "total_amount": 149.47,
  "return_window_days": 90,
  "is_estimated_return_window": true,
  "return_deadline": "2026-02-13",
  "suggested_return_url": "https://www.target.com/returns",
  "items": [
    {"name": "WIRELESS HEADPHONES", "price": 79.99}
  ],
  "confidence_score": 60
}
```

**Dashboard Shows**:
```
⚠️ Low confidence (60%) - Please verify data
Merchant: Target (guessed)
Date: Nov 15, 2025 (estimated)
```

**User Action**: Can edit manually or use "Manual Entry" mode

---

### Scenario 8: Handwritten Receipt (Small Business)

**Example Receipt**: Handwritten note
```
Joe's Coffee Shop

2x Latte            $8.00
1x Muffin           $3.50
1x Cookie           $2.00

Total: $13.50
Cash

Nov 29, 2025
```

**GPT-4 Vision Output**:
```json
{
  "merchant_name": "Joe's Coffee Shop",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 13.50,
  "return_window_days": 30,
  "is_estimated_return_window": true,
  "return_deadline": "2025-12-29",
  "suggested_return_url": "https://www.google.com/search?q=Joe%27s+Coffee+Shop+returns",
  "items": [
    {"name": "2x Latte", "price": 8.00},
    {"name": "1x Muffin", "price": 3.50},
    {"name": "1x Cookie", "price": 2.00}
  ],
  "confidence_score": 85
}
```

**Key Features**:
- ✅ Reads handwriting
- ✅ Handles informal formatting
- ✅ Unknown merchant → 30 days
- ✅ Generates search URL

---

## 🎯 Usage Patterns

### Pattern 1: Daily Receipt Scanning

**Workflow**:
```
Morning shopping trip → Capture receipt → Auto-saved
Lunch purchase → Capture receipt → Auto-saved
Evening errands → Capture receipt → Auto-saved

Weekly review → Dashboard shows all receipts
Sort by return deadline → See urgent returns first
```

**Cost**: 3 receipts/day × 30 days = 90 receipts/month = **$2.70/month**

### Pattern 2: Monthly Expense Tracking

**Workflow**:
```
Month-end → Scan all receipts from wallet
GPT-4 extracts all data → Saves to dashboard
Export to CSV (future feature)
Import to accounting software
```

**Cost**: 30 receipts/month = **$0.30/month**

### Pattern 3: Return Window Management

**Workflow**:
```
Buy electronics → Scan receipt → 15-day deadline set
App sends reminder on day 10: "5 days left to return"
Decide to keep or return
Mark as "completed" if keeping
```

**Perfect for**:
- High-value purchases
- Short return windows
- Gift purchases (return later)

---

## 🔧 Advanced Usage

### Custom System Prompt

Edit `src/lib/openai-service.ts` to customize extraction:

```typescript
const RECEIPT_EXTRACTION_PROMPT = `
You are an expert receipt analyzer for BUSINESS EXPENSES.

Extract data with these additional fields:
{
  ...[existing fields],
  "expense_category": "Travel|Meals|Supplies|Equipment",
  "tax_deductible": true|false,
  "requires_approval": true|false
}

CATEGORY RULES:
- Hotels, flights → Travel
- Restaurants → Meals
- Office supplies → Supplies
- Over $500 → requires_approval
- Meals + Travel → tax_deductible
`;
```

### Batch Processing

Process multiple receipts in one session:

```typescript
// Future feature - not yet implemented
const receipts = [image1, image2, image3];

const results = await Promise.all(
  receipts.map(img => extractReceiptData(img))
);

// Save all at once
results.forEach(({ receipt, items }) => {
  saveReceipt(receipt);
  items.forEach(saveItem);
});
```

### Export to CSV

```typescript
// Future feature - not yet implemented
const allReceipts = getReceipts();

const csv = allReceipts.map(r =>
  `${r.merchantName},${r.purchaseDate},${r.totalAmount}`
).join('\n');

downloadCSV(csv);
```

---

## 🐛 Troubleshooting Examples

### Issue: API Key Not Working

**Symptoms**:
- Console: "OpenAI API key not found"
- UI: "📝 Using mock data"

**Solution**:
```bash
# Check .env file exists
ls -la .env

# Check contents
cat .env
# Should show: VITE_OPENAI_API_KEY=sk-...

# Restart dev server
npm run dev
```

### Issue: Low Confidence Scores

**Example**: Receipt returns confidence: 45

**Causes**:
- Poor lighting
- Crumpled paper
- Faded ink
- Non-standard format

**Solutions**:
1. **Better photo**: Good lighting, flat surface
2. **Use manual entry**: Tap "Manual Entry" button
3. **Upgrade model**: Use `gpt-4o` instead of `gpt-4o-mini`
4. **Edit after scan**: Manually correct fields

### Issue: Wrong Merchant Name

**Example**: "TGT STORE #1234" instead of "Target"

**Fix**: Update normalization in `src/lib/ocr-extraction.ts`:

```typescript
const MERCHANT_POLICIES: Record<string, MerchantPolicy> = {
  'Target': {
    aliases: ['TGT', 'TARGET STORE', 'TARGET CORP', 'TGT STORE'],
    //        ^^^^^ Add more variations
  },
};
```

---

## 📊 Cost Examples

### Example 1: Personal Use (Light)
- 5 receipts/day
- 150 receipts/month
- Cost: **$1.50/month**

### Example 2: Personal Use (Heavy)
- 15 receipts/day
- 450 receipts/month
- Cost: **$4.50/month**

### Example 3: Small Business
- 50 receipts/day
- 1,500 receipts/month
- Cost: **$15/month**

### Example 4: Enterprise
- 500 receipts/day
- 15,000 receipts/month
- Cost: **$150/month**

**Recommendation**: Start with personal plan, upgrade as needed.

---

## 🎓 Learning Examples

### Example 1: Understanding the Flow

Add console logs to trace execution:

```typescript
// In src/lib/ocr-extraction.ts
export async function extractReceiptData(imageDataUrl: string) {
  console.log('1. Starting extraction...');

  if (isOpenAIConfigured()) {
    console.log('2. API key found - using GPT-4 Vision');
    try {
      const result = await analyzeReceiptWithGPT4Vision(imageDataUrl);
      console.log('3. GPT-4 Vision succeeded:', result);
      return result;
    } catch (error) {
      console.log('4. GPT-4 Vision failed:', error);
      console.log('5. Falling back to mock data');
    }
  }

  console.log('6. Using mock extraction');
  // ... mock extraction code
}
```

### Example 2: Custom Merchant

Add your favorite store:

```typescript
// In src/lib/ocr-extraction.ts
const MERCHANT_POLICIES: Record<string, MerchantPolicy> = {
  'Trader Joe\'s': {
    returnDays: 30,
    returnUrl: 'https://www.traderjoes.com/home/contact-us/faqs',
    aliases: ['TRADER JOES', 'TJS', 'TRADER JOE'],
  },
  // ... existing merchants
};
```

### Example 3: Test Different Models

```typescript
// In src/lib/openai-service.ts
const response = await openai.chat.completions.create({
  model: 'gpt-4o',        // Try full GPT-4o
  // model: 'gpt-4o-mini', // Original
  // ...
});
```

Compare accuracy and cost!

---

## 🚀 Production Deployment Example

### Step 1: Create Next.js API Route

```typescript
// app/api/analyze-receipt/route.ts
import OpenAI from 'openai';
import { RECEIPT_EXTRACTION_PROMPT } from '@/lib/prompts';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY // Server-side only
});

export async function POST(req: Request) {
  const { imageUrl } = await req.json();

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: RECEIPT_EXTRACTION_PROMPT },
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

### Step 2: Update Frontend

```typescript
// src/lib/openai-service.ts
export async function analyzeReceiptWithGPT4Vision(imageUrl: string) {
  // Call backend API instead of OpenAI directly
  const response = await fetch('/api/analyze-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl }),
  });

  if (!response.ok) {
    throw new Error('Receipt analysis failed');
  }

  return response.json();
}
```

### Step 3: Deploy

```bash
# Deploy to Vercel
vercel deploy

# Set environment variable in Vercel dashboard
OPENAI_API_KEY=sk-...

# Done! API key never exposed to client
```

---

## ✅ Summary

This implementation provides:

- ✅ **Real receipt extraction** with GPT-4 Vision
- ✅ **Mock data fallback** for development
- ✅ **Smart error recovery** on API failures
- ✅ **Cost-effective** at ~$0.01 per receipt
- ✅ **Production-ready** with server-side options
- ✅ **Well-documented** with examples

Start with mock data, add API key when ready, deploy to production with backend API!

🚀 **Happy scanning!**
