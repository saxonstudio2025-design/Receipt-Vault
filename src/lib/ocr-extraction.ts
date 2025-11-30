import { type OCRExtractionResult } from './types';
import { analyzeReceiptWithGPT4Vision, isOpenAIConfigured } from './openai-service';

// Merchant-specific return policies database
interface MerchantPolicy {
  returnDays: number;
  returnUrl: string;
  aliases: string[]; // Common variations of the name
}

const MERCHANT_POLICIES: Record<string, MerchantPolicy> = {
  'Target': {
    returnDays: 90,
    returnUrl: 'https://www.target.com/returns',
    aliases: ['TGT', 'TARGET STORE', 'TARGET CORP'],
  },
  'Walmart': {
    returnDays: 90,
    returnUrl: 'https://www.walmart.com/returns',
    aliases: ['WAL-MART', 'WALMART STORE', 'WALMART INC'],
  },
  'Costco': {
    returnDays: 90,
    returnUrl: 'https://www.costco.com/returns',
    aliases: ['COSTCO WHOLESALE'],
  },
  'Amazon': {
    returnDays: 30,
    returnUrl: 'https://www.amazon.com/returns',
    aliases: ['AMZN', 'AMAZON.COM'],
  },
  'Best Buy': {
    returnDays: 15,
    returnUrl: 'https://www.bestbuy.com/returns',
    aliases: ['BEST BUY STORES', 'BBY'],
  },
  'Apple': {
    returnDays: 14,
    returnUrl: 'https://www.apple.com/returns',
    aliases: ['APPLE STORE', 'APPLE INC'],
  },
  'Home Depot': {
    returnDays: 90,
    returnUrl: 'https://www.homedepot.com/returns',
    aliases: ['THE HOME DEPOT', 'HOME DEPOT STORE'],
  },
  'Lowe\'s': {
    returnDays: 90,
    returnUrl: 'https://www.lowes.com/returns',
    aliases: ['LOWES', 'LOWE\'S HOME'],
  },
  'CVS': {
    returnDays: 60,
    returnUrl: 'https://www.cvs.com/help/returns',
    aliases: ['CVS PHARMACY', 'CVS STORE'],
  },
  'Walgreens': {
    returnDays: 30,
    returnUrl: 'https://www.walgreens.com/returns',
    aliases: ['WALGREENS PHARMACY'],
  },
  'Nordstrom': {
    returnDays: 365,
    returnUrl: 'https://www.nordstrom.com/returns',
    aliases: ['NORDSTROM INC'],
  },
  'Macy\'s': {
    returnDays: 90,
    returnUrl: 'https://www.macys.com/returns',
    aliases: ['MACYS', 'MACY\'S INC'],
  },
  'REI': {
    returnDays: 365,
    returnUrl: 'https://www.rei.com/returns',
    aliases: ['REI CO-OP'],
  },
  'Whole Foods': {
    returnDays: 90,
    returnUrl: 'https://www.wholefoodsmarket.com/returns',
    aliases: ['WHOLE FOODS MARKET', 'WFM'],
  },
};

/**
 * Clean and normalize merchant name
 */
function normalizeMerchantName(rawName: string): { cleaned: string; policy?: MerchantPolicy } {
  const upper = rawName.toUpperCase().trim();

  // Check for exact matches or aliases
  for (const [merchantName, policy] of Object.entries(MERCHANT_POLICIES)) {
    if (upper.includes(merchantName.toUpperCase())) {
      return { cleaned: merchantName, policy };
    }
    for (const alias of policy.aliases) {
      if (upper.includes(alias)) {
        return { cleaned: merchantName, policy };
      }
    }
  }

  // Clean up generic store formatting
  let cleaned = rawName
    .replace(/\s*#\d+.*$/i, '') // Remove store numbers
    .replace(/\s+STORE.*$/i, '') // Remove "STORE" suffix
    .replace(/\s+INC\.?.*$/i, '') // Remove "INC" suffix
    .trim();

  return { cleaned, policy: undefined };
}

/**
 * Parse ISO date string or construct from partial date
 */
function parseReceiptDate(dateStr: string): string {
  // If already in ISO format, return as-is
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  // Common receipt date formats: MM/DD/YY, MM-DD-YY, M/D/YY
  const patterns = [
    /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,
    /(\d{1,2})-(\d{1,2})-(\d{2,4})/,
  ];

  for (const pattern of patterns) {
    const match = dateStr.match(pattern);
    if (match) {
      let [, month, day, year] = match;

      // Pad single digits
      month = month.padStart(2, '0');
      day = day.padStart(2, '0');

      // Handle 2-digit years
      if (year.length === 2) {
        const yearNum = parseInt(year);
        year = yearNum > 50 ? `19${year}` : `20${year}`;
      }

      return `${year}-${month}-${day}`;
    }
  }

  // Fallback to current date if parsing fails
  return new Date().toISOString().split('T')[0];
}

/**
 * Calculate return deadline from purchase date and window days
 */
function calculateReturnDeadline(purchaseDateISO: string, windowDays: number): string {
  const purchaseDate = new Date(purchaseDateISO);
  const deadline = new Date(purchaseDate);
  deadline.setDate(deadline.getDate() + windowDays);
  return deadline.toISOString().split('T')[0];
}

/**
 * Extract return policy from receipt text
 */
function extractReturnPolicy(text: string, merchantPolicy?: MerchantPolicy): {
  windowDays: number;
  isEstimated: boolean;
} {
  // Look for explicit return window text
  const patterns = [
    /return\s+within\s+(\d+)\s+days?/i,
    /(\d+)\s+day\s+return/i,
    /return\s+policy:?\s+(\d+)\s+days?/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return {
        windowDays: parseInt(match[1]),
        isEstimated: false,
      };
    }
  }

  // Check for "final sale" or "clearance"
  if (/final\s+sale|clearance|no\s+returns?/i.test(text)) {
    return {
      windowDays: 0,
      isEstimated: false,
    };
  }

  // Use merchant policy if available
  if (merchantPolicy) {
    return {
      windowDays: merchantPolicy.returnDays,
      isEstimated: true,
    };
  }

  // Default fallback
  return {
    windowDays: 30,
    isEstimated: true,
  };
}

/**
 * Extract currency from receipt text or merchant
 */
function extractCurrency(text: string): string {
  const currencySymbols: Record<string, string> = {
    '$': 'USD',
    '£': 'GBP',
    '€': 'EUR',
    '¥': 'JPY',
  };

  for (const [symbol, code] of Object.entries(currencySymbols)) {
    if (text.includes(symbol)) {
      return code;
    }
  }

  return 'USD'; // Default to USD
}

/**
 * Main OCR extraction function
 * Uses GPT-4 Vision for intelligent receipt analysis when API key is configured
 * Falls back to mock data for development/testing
 */
export async function extractReceiptData(
  imageDataUrl: string,
  ocrText?: string
): Promise<OCRExtractionResult> {
  // Try to use GPT-4 Vision if configured
  if (isOpenAIConfigured() && !ocrText) {
    try {
      console.log('Using GPT-4 Vision for receipt analysis...');
      const result = await analyzeReceiptWithGPT4Vision(imageDataUrl);
      console.log('GPT-4 Vision analysis successful:', result);
      return result;
    } catch (error) {
      console.error('GPT-4 Vision failed, falling back to mock extraction:', error);
      // Fall through to mock extraction
    }
  }

  // Fallback: Use mock data or manual OCR text for development/testing
  console.log('Using mock OCR extraction (GPT-4 Vision not configured or failed)');

  const mockOCRText = ocrText || `
    TARGET STORE #1234
    123 Main St, City, ST 12345

    WIRELESS HEADPHONES        $79.99
    USB-C CABLE 6FT            $19.99
    PHONE CASE CLEAR           $24.99
    SNACKS VARIETY             $12.50

    SUBTOTAL                  $137.47
    TAX                        $12.00
    TOTAL                     $149.47

    VISA ****1234
    DATE: 11/15/2025

    Return within 90 days with receipt
    Visit target.com/returns
  `;

  // Extract merchant
  const merchantMatch = normalizeMerchantName(
    mockOCRText.split('\n')[0] || 'Unknown Store'
  );

  // Extract date
  const dateMatch = mockOCRText.match(/DATE:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  const rawDate = dateMatch ? dateMatch[1] : new Date().toISOString().split('T')[0];
  const purchaseDate = parseReceiptDate(rawDate);

  // Extract currency
  const currency = extractCurrency(mockOCRText);

  // Extract total
  const totalMatch = mockOCRText.match(/TOTAL\s+\$?(\d+\.?\d*)/i);
  const totalAmount = totalMatch ? parseFloat(totalMatch[1]) : 0;

  // Extract return policy
  const returnPolicy = extractReturnPolicy(mockOCRText, merchantMatch.policy);

  // Calculate return deadline
  const returnDeadline = calculateReturnDeadline(purchaseDate, returnPolicy.windowDays);

  // Extract items (top 3 most expensive)
  const itemMatches = Array.from(
    mockOCRText.matchAll(/^([A-Z][A-Z\s]+?)\s+\$?(\d+\.?\d+)$/gim)
  );

  const items = itemMatches
    .map(match => ({
      name: match[1].trim(),
      price: parseFloat(match[2]),
    }))
    .filter(item => !['SUBTOTAL', 'TAX', 'TOTAL'].includes(item.name))
    .sort((a, b) => b.price - a.price)
    .slice(0, 3);

  // Determine return URL
  const suggestedReturnUrl = merchantMatch.policy?.returnUrl || `https://www.google.com/search?q=${encodeURIComponent(merchantMatch.cleaned + ' returns')}`;

  // Calculate confidence score
  const hasDate = !!dateMatch;
  const hasTotal = !!totalMatch;
  const hasItems = items.length > 0;
  const hasMerchant = merchantMatch.cleaned.length > 0;

  let confidence = 0;
  if (hasMerchant) confidence += 25;
  if (hasDate) confidence += 25;
  if (hasTotal) confidence += 25;
  if (hasItems) confidence += 25;

  const result: OCRExtractionResult = {
    merchant_name: merchantMatch.cleaned,
    purchase_date: purchaseDate,
    currency,
    total_amount: totalAmount,
    return_window_days: returnPolicy.windowDays,
    is_estimated_return_window: returnPolicy.isEstimated,
    return_deadline: returnDeadline,
    suggested_return_url: suggestedReturnUrl,
    items,
    confidence_score: confidence,
  };

  return result;
}

/**
 * Process extracted OCR data and convert to application format
 */
export function convertOCRToReceiptData(ocrResult: OCRExtractionResult) {
  const receiptId = `receipt-${Date.now()}`;
  const purchaseDate = new Date(ocrResult.purchase_date);
  const returnDeadline = new Date(ocrResult.return_deadline);

  return {
    receipt: {
      id: receiptId,
      merchantName: ocrResult.merchant_name,
      purchaseDate,
      totalAmount: ocrResult.total_amount,
      currency: ocrResult.currency,
      returnWindowDays: ocrResult.return_window_days,
      isEstimatedReturnWindow: ocrResult.is_estimated_return_window,
      returnDeadline,
      suggestedReturnUrl: ocrResult.suggested_return_url,
      imageUrl: undefined,
      status: 'active' as const,
      createdAt: new Date(),
    },
    items: ocrResult.items.map((item, index) => ({
      id: `item-${Date.now()}-${index}`,
      receiptId,
      productName: item.name,
      price: item.price,
      returnDeadline,
      warrantyExpiry: new Date(purchaseDate.getTime() + 365 * 24 * 60 * 60 * 1000),
      status: 'active' as const,
      createdAt: new Date(),
    })),
  };
}
