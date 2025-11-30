import OpenAI from 'openai';
import { type OCRExtractionResult } from './types';

/**
 * OpenAI GPT-4 Vision service for receipt OCR extraction
 * Analyzes receipt images and extracts structured data
 */

// System prompt for GPT-4 Vision to extract receipt data
const RECEIPT_EXTRACTION_PROMPT = `You are an expert receipt analyzer. Extract data from the receipt image and return ONLY a valid JSON object with the following structure:

{
  "merchant_name": "Store name (cleaned, no store numbers or suffixes)",
  "purchase_date": "YYYY-MM-DD format",
  "currency": "USD, GBP, EUR, or JPY based on currency symbol",
  "total_amount": 123.45,
  "return_window_days": 30,
  "is_estimated_return_window": true,
  "return_deadline": "YYYY-MM-DD (calculated from purchase_date + return_window_days)",
  "suggested_return_url": "Merchant's return policy URL or search query",
  "items": [
    {"name": "PRODUCT NAME", "price": 12.34}
  ],
  "confidence_score": 85
}

EXTRACTION RULES:
1. merchant_name: Clean up store name (remove "#1234", "STORE", "INC" suffixes)
2. purchase_date: Parse date to YYYY-MM-DD format (if year missing, use current year)
3. currency: Detect from symbols ($ = USD, £ = GBP, € = EUR, ¥ = JPY)
4. total_amount: Extract final total amount after tax
5. return_window_days:
   - Search receipt text for "Return within X days" or "X day return policy"
   - If "Final Sale" or "Clearance" or "No Returns" found, use 0
   - Otherwise estimate based on merchant:
     * Target/Walmart/Costco/Home Depot/Lowe's/Whole Foods/Macy's = 90 days
     * Nordstrom/REI = 365 days
     * CVS = 60 days
     * Amazon/Walgreens = 30 days
     * Best Buy = 15 days
     * Apple = 14 days
     * Unknown merchants = 30 days (default)
6. is_estimated_return_window: false if found explicit text, true if estimated
7. return_deadline: Add return_window_days to purchase_date
8. suggested_return_url: Known merchant return URLs or Google search query
9. items: Extract top 3 most expensive items (exclude SUBTOTAL, TAX, TOTAL)
10. confidence_score: 0-100 based on data completeness
    - +25 for merchant name found
    - +25 for date found
    - +25 for total amount found
    - +25 for items found

IMPORTANT:
- Return ONLY valid JSON, no markdown code blocks or explanations
- Ensure all dates are in YYYY-MM-DD format
- If any field cannot be determined, use reasonable defaults
- Clean merchant names: "TGT #1234 STORE" → "Target"`;

/**
 * Initialize OpenAI client with API key
 * In production, this should use environment variables
 */
function createOpenAIClient(): OpenAI {
  // Try to get API key from environment variables
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY || process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      'OpenAI API key not found. Please set VITE_OPENAI_API_KEY environment variable.'
    );
  }

  return new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true, // Required for client-side usage
  });
}

/**
 * Analyze receipt image using GPT-4 Vision
 * @param imageUrl - Base64 data URL or public URL of the receipt image
 * @returns Extracted receipt data in structured format
 */
export async function analyzeReceiptWithGPT4Vision(
  imageUrl: string
): Promise<OCRExtractionResult> {
  try {
    const openai = createOpenAIClient();

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Cost-effective and fast for vision tasks
      messages: [
        {
          role: 'system',
          content: RECEIPT_EXTRACTION_PROMPT,
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyze this receipt and extract the data.' },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high', // Use high detail for better accuracy
              },
            },
          ],
        },
      ],
      max_tokens: 500,
      response_format: { type: 'json_object' }, // Forces JSON mode
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No response from GPT-4 Vision');
    }

    const receiptData = JSON.parse(content) as OCRExtractionResult;

    // Validate required fields
    if (!receiptData.merchant_name || !receiptData.purchase_date) {
      throw new Error('Invalid receipt data: missing required fields');
    }

    return receiptData;
  } catch (error) {
    console.error('GPT-4 Vision analysis failed:', error);

    // Re-throw with more context
    if (error instanceof Error) {
      throw new Error(`Receipt analysis failed: ${error.message}`);
    }

    throw new Error('Receipt analysis failed: Unknown error');
  }
}

/**
 * Check if OpenAI API key is configured
 */
export function isOpenAIConfigured(): boolean {
  return !!(import.meta.env.VITE_OPENAI_API_KEY || process.env.OPENAI_API_KEY);
}

/**
 * Get configuration instructions for users
 */
export function getOpenAISetupInstructions(): string {
  return `
To enable GPT-4 Vision receipt analysis:

1. Get an OpenAI API key from https://platform.openai.com/api-keys
2. Create a .env file in the project root
3. Add: VITE_OPENAI_API_KEY=your_api_key_here
4. Restart the development server

Note: GPT-4 Vision costs approximately $0.01 per receipt analysis.
For production use, consider implementing server-side API routes to protect your API key.
  `.trim();
}
