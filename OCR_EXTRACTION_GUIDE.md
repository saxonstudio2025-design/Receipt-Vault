# OCR Financial Data Extraction Engine

## Overview

This is an advanced Optical Character Recognition (OCR) and financial data extraction engine for the Receipt Vault application. It analyzes receipt images and extracts structured financial data with intelligent merchant recognition and return policy detection.

## Features

### 1. **Intelligent Merchant Recognition**
- Automatically identifies and normalizes merchant names
- Supports 14+ major retailers with pre-configured policies
- Cleans up store names (removes store numbers, formatting)
- Example: "TGT #1234 STore" → "Target"

### 2. **Smart Return Policy Detection**
- Scans receipt text for explicit return policies
- Falls back to merchant-specific knowledge base
- Handles special cases (Final Sale, Clearance = 0 days)
- Confidence tracking (estimated vs. text-based)

### 3. **Automatic Date Processing**
- Parses multiple date formats (MM/DD/YY, MM-DD-YY)
- Converts to ISO 8601 format (YYYY-MM-DD)
- Assumes current year (2025) if missing
- Calculates return deadlines automatically

### 4. **Financial Data Extraction**
- Extracts total amount, currency
- Identifies top 3 most expensive items
- Validates data completeness
- Returns confidence score (1-100)

## Supported Merchants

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

## JSON Output Schema

The extraction engine returns data in strict JSON format:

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
    {
      "name": "WIRELESS HEADPHONES",
      "price": 79.99
    },
    {
      "name": "PHONE CASE CLEAR",
      "price": 24.99
    },
    {
      "name": "USB-C CABLE 6FT",
      "price": 19.99
    }
  ],
  "confidence_score": 100
}
```

## Extraction Rules

### 1. Merchant Name
- Extracts the business name from the receipt header
- Normalizes against known merchant database
- Removes store numbers and formatting
- Falls back to cleaned raw text if no match

### 2. Purchase Date
- Looks for date patterns in receipt text
- Supports formats: MM/DD/YY, MM-DD-YY, M/D/YY
- Converts to ISO 8601: YYYY-MM-DD
- Defaults to current year (2025) if year missing
- Falls back to current date if parsing fails

### 3. Currency
- Detects currency symbols ($, £, €, ¥)
- Maps to ISO currency codes (USD, GBP, EUR, JPY)
- Defaults to USD

### 4. Total Amount
- Extracts final total from receipt
- Returns as float number (no currency symbol)
- Validates against subtotal + tax

### 5. Return Policy (CRITICAL)
- **Priority 1**: Scans text for explicit policies
  - "Return within X days"
  - "X day return"
  - "Return policy: X days"
- **Priority 2**: Checks for special cases
  - "Final Sale" → 0 days
  - "Clearance" → 0 days
  - "No returns" → 0 days
- **Priority 3**: Uses merchant knowledge base
  - Sets `is_estimated_return_window: true`
- **Fallback**: 30 days (estimated)

### 6. Return Deadline
- Automatically calculated: purchase_date + return_window_days
- Returns ISO 8601 format: YYYY-MM-DD

### 7. Suggested Return URL
- Uses merchant-specific return portal
- Falls back to Google search if merchant unknown

### 8. Items
- Extracts item name and price pairs
- Filters out subtotals, tax, total lines
- Returns top 3 most expensive items
- Sorted by price (descending)

### 9. Confidence Score
- Calculated based on data completeness:
  - Merchant found: +25 points
  - Date parsed: +25 points
  - Total extracted: +25 points
  - Items found: +25 points
- Range: 0-100

## Usage Examples

### Basic OCR Extraction

```typescript
import { extractReceiptData, convertOCRToReceiptData } from '@/lib/ocr-extraction';
import { saveReceipt, saveItem } from '@/lib/storage';

// Capture image from camera
const imageDataUrl = captureImageFromVideo(videoElement);

// Run OCR extraction
const ocrResult = await extractReceiptData(imageDataUrl);

// Convert to app format
const { receipt, items } = convertOCRToReceiptData(ocrResult);

// Save to storage
saveReceipt(receipt);
items.forEach(item => saveItem(item));
```

### Manual Text Processing

```typescript
const customReceiptText = `
  WALMART SUPERCENTER #5678
  123 Main Street

  ITEM A     $15.99
  ITEM B     $25.50

  TOTAL      $41.49
  DATE: 12/01/2025

  Return within 90 days
`;

const result = await extractReceiptData('', customReceiptText);
console.log(result);
// {
//   merchant_name: "Walmart",
//   purchase_date: "2025-12-01",
//   total_amount: 41.49,
//   return_window_days: 90,
//   is_estimated_return_window: false,
//   ...
// }
```

### Confidence Score Interpretation

- **90-100**: Excellent - All data extracted successfully
- **75-89**: Good - Most data extracted, minor fields missing
- **50-74**: Fair - Core data present, some gaps
- **25-49**: Poor - Partial extraction, manual review needed
- **0-24**: Failed - Consider manual entry

## Implementation Details

### File Structure

```
src/lib/
├── ocr-extraction.ts      # Core OCR logic and merchant policies
├── image-capture.ts       # Image processing utilities
└── types.ts               # TypeScript interfaces

src/routes/
└── scan.tsx               # Camera capture + OCR integration
```

### Key Functions

#### `extractReceiptData(imageDataUrl, ocrText?)`
Main extraction function. Takes image data URL and optional OCR text.

**Parameters:**
- `imageDataUrl`: Base64 encoded image
- `ocrText`: (Optional) Pre-extracted text for testing

**Returns:** `OCRExtractionResult`

#### `convertOCRToReceiptData(ocrResult)`
Converts OCR output to app-specific Receipt/Item format.

**Parameters:**
- `ocrResult`: OCRExtractionResult object

**Returns:** `{ receipt: Receipt, items: ReceiptItem[] }`

#### `normalizeMerchantName(rawName)`
Cleans and matches merchant names against known database.

#### `extractReturnPolicy(text, merchantPolicy?)`
Extracts or estimates return window from receipt text.

#### `calculateReturnDeadline(purchaseDate, windowDays)`
Calculates the exact return deadline date.

## Integration with Real OCR Services

The current implementation uses mock data. To integrate with real OCR:

### Option 1: Google Cloud Vision API

```typescript
export async function extractReceiptData(imageDataUrl: string) {
  const response = await fetch('https://vision.googleapis.com/v1/images:annotate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [{
        image: { content: imageDataUrl.split(',')[1] },
        features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
      }],
    }),
  });

  const data = await response.json();
  const ocrText = data.responses[0].fullTextAnnotation.text;

  // Continue with existing extraction logic...
}
```

### Option 2: AWS Textract

```typescript
import { TextractClient, AnalyzeExpenseCommand } from '@aws-sdk/client-textract';

export async function extractReceiptData(imageDataUrl: string) {
  const client = new TextractClient({ region: 'us-east-1' });
  const imageBytes = dataURLtoBlob(imageDataUrl);

  const command = new AnalyzeExpenseCommand({
    Document: { Bytes: imageBytes },
  });

  const response = await client.send(command);
  // Parse response and extract fields...
}
```

### Option 3: GPT-4 Vision API

```typescript
export async function extractReceiptData(imageDataUrl: string) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4-vision-preview',
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Extract receipt data in JSON format...',
          },
          {
            type: 'image_url',
            image_url: { url: imageDataUrl },
          },
        ],
      }],
      max_tokens: 1000,
    }),
  });

  const data = await response.json();
  const jsonResult = JSON.parse(data.choices[0].message.content);
  return jsonResult;
}
```

## Testing

### Test Cases

1. **Standard Receipt** - All fields present
2. **Missing Year** - Date without year (defaults to 2025)
3. **Final Sale** - Return window should be 0
4. **Unknown Merchant** - Should estimate 30 days
5. **Multiple Date Formats** - MM/DD/YY, MM-DD-YYYY
6. **Currency Symbols** - $, £, €, ¥
7. **Poor Image Quality** - Low confidence score

### Example Test

```typescript
const testReceipt = `
  BEST BUY #9999
  LAPTOP COMPUTER     $899.99
  MOUSE WIRELESS       $29.99
  TOTAL              $929.98
  11/29/25
  Electronics: 15 day return
`;

const result = await extractReceiptData('', testReceipt);

console.assert(result.merchant_name === 'Best Buy');
console.assert(result.return_window_days === 15);
console.assert(result.is_estimated_return_window === false);
console.assert(result.items[0].name === 'LAPTOP COMPUTER');
console.assert(result.items[0].price === 899.99);
```

## Performance Optimization

1. **Image Compression**: Reduces size to max 1200x1600px, 70% quality
2. **localStorage Caching**: Images cached with 2MB limit
3. **Async Processing**: Non-blocking OCR extraction
4. **Error Handling**: Graceful fallback to manual entry

## Error Handling

```typescript
try {
  const result = await extractReceiptData(imageDataUrl);

  if (result.confidence_score < 50) {
    console.warn('Low confidence, consider manual review');
  }

  // Process result...
} catch (error) {
  console.error('OCR failed:', error);
  // Fallback to manual entry
  showManualEntryForm();
}
```

## Future Enhancements

1. **Machine Learning**: Train custom model on receipt dataset
2. **Multi-language Support**: Detect and parse non-English receipts
3. **Warranty Detection**: Extract warranty terms from text
4. **Tax Calculation**: Validate total = subtotal + tax
5. **Itemized Categories**: Classify items by category
6. **Barcode Scanning**: Product lookup via UPC/EAN codes
7. **Receipt Fraud Detection**: Validate authenticity
8. **Bulk Processing**: Upload multiple receipts at once

## API Reference

See `src/lib/types.ts` for complete TypeScript interfaces:
- `OCRExtractionResult`
- `OCRExtractedItem`
- `Receipt`
- `ReceiptItem`
