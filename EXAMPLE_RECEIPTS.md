# Example Receipt Formats for OCR Testing

This document contains sample receipt text formats for testing the OCR extraction engine.

## Example 1: Target Receipt (Standard Format)

```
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
```

**Expected Output:**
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

---

## Example 2: Apple Store Receipt (Premium Electronics)

```
Apple Store
The Grove, Los Angeles

MacBook Air M3               $1,199.00
USB-C to MagSafe Cable         $49.00
AppleCare+ 3 Year             $249.00

Subtotal:                   $1,497.00
Sales Tax (9.5%):             $142.22
Total:                      $1,639.22

Card: •••• 5678
11/29/2025 14:23

Returns accepted within 14 days
apple.com/returns

FINAL SALE - AppleCare+
```

**Expected Output:**
```json
{
  "merchant_name": "Apple",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 1639.22,
  "return_window_days": 14,
  "is_estimated_return_window": false,
  "return_deadline": "2025-12-13",
  "suggested_return_url": "https://www.apple.com/returns",
  "items": [
    {"name": "MacBook Air M3", "price": 1199.00},
    {"name": "AppleCare+ 3 Year", "price": 249.00},
    {"name": "USB-C to MagSafe Cable", "price": 49.00}
  ],
  "confidence_score": 100
}
```

---

## Example 3: Walmart Receipt (Budget Shopping)

```
WAL-MART SUPERCENTER #5678
456 Oak Avenue
Anytown, USA

GROCERY ITEMS:
MILK GALLON 2%                 $3.98
BREAD WHEAT LOAF               $2.47
EGGS LARGE DOZEN               $4.32
CHICKEN BREAST 2LB            $12.96

HOUSEHOLD:
PAPER TOWELS 6PK              $18.99
LAUNDRY DETERGENT             $11.47

--------------------------------
SUBTOTAL                      $54.19
TAX                            $3.79
TOTAL                         $57.98

DEBIT CARD ****9012
12-01-25  10:45 AM

90 Day Return Policy
Save your receipt!
walmart.com/returns
```

**Expected Output:**
```json
{
  "merchant_name": "Walmart",
  "purchase_date": "2025-12-01",
  "currency": "USD",
  "total_amount": 57.98,
  "return_window_days": 90,
  "is_estimated_return_window": false,
  "return_deadline": "2026-03-02",
  "suggested_return_url": "https://www.walmart.com/returns",
  "items": [
    {"name": "PAPER TOWELS 6PK", "price": 18.99},
    {"name": "CHICKEN BREAST 2LB", "price": 12.96},
    {"name": "LAUNDRY DETERGENT", "price": 11.47}
  ],
  "confidence_score": 100
}
```

---

## Example 4: Best Buy Receipt (Electronics - Short Return Window)

```
BEST BUY #9999
Electronics Superstore
789 Tech Blvd

GAMING LAPTOP RTX4070        $1,499.99
WIRELESS MOUSE GAMING           $79.99
HDMI CABLE 10FT                 $24.99
LAPTOP COOLING PAD              $39.99

SUBTOTAL                     $1,644.96
TAX (8%)                       $131.60
═══════════════════════════════════
TOTAL                        $1,776.56

MASTERCARD ****3456
Date: 11/20/2025

Electronics: 15 Day Return Policy
bestbuy.com/returns
```

**Expected Output:**
```json
{
  "merchant_name": "Best Buy",
  "purchase_date": "2025-11-20",
  "currency": "USD",
  "total_amount": 1776.56,
  "return_window_days": 15,
  "is_estimated_return_window": false,
  "return_deadline": "2025-12-05",
  "suggested_return_url": "https://www.bestbuy.com/returns",
  "items": [
    {"name": "GAMING LAPTOP RTX4070", "price": 1499.99},
    {"name": "WIRELESS MOUSE GAMING", "price": 79.99},
    {"name": "LAPTOP COOLING PAD", "price": 39.99}
  ],
  "confidence_score": 100
}
```

---

## Example 5: Costco Receipt (No Year in Date)

```
COSTCO WHOLESALE
Membership #12345678901
Store #456

ORGANIC ALMONDS 3LB           $24.99
ROTISSERIE CHICKEN             $4.99
KIRKLAND BATTERIES 48PK       $19.99
PAPER PLATES 300CT            $14.99

MERCHANDISE                   $64.96
TAX                            $4.55
TOTAL                         $69.51

VISA ****7890
11/29  16:42
```

**Expected Output:**
```json
{
  "merchant_name": "Costco",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 69.51,
  "return_window_days": 90,
  "is_estimated_return_window": true,
  "return_deadline": "2026-02-27",
  "suggested_return_url": "https://www.costco.com/returns",
  "items": [
    {"name": "ORGANIC ALMONDS 3LB", "price": 24.99},
    {"name": "KIRKLAND BATTERIES 48PK", "price": 19.99},
    {"name": "PAPER PLATES 300CT", "price": 14.99}
  ],
  "confidence_score": 100
}
```

---

## Example 6: Final Sale / Clearance (0 Day Return)

```
NORDSTROM RACK
Clearance Center

DESIGNER DRESS - CLEARANCE    $89.99
SHOES HEELS - FINAL SALE      $44.99
HANDBAG - AS IS               $59.99

SUBTOTAL                     $194.97
TAX                           $17.05
TOTAL                        $212.02

AMEX ****1111
Date: 11/28/2025

⚠ FINAL SALE - NO RETURNS
All clearance items sold AS-IS
```

**Expected Output:**
```json
{
  "merchant_name": "Nordstrom",
  "purchase_date": "2025-11-28",
  "currency": "USD",
  "total_amount": 212.02,
  "return_window_days": 0,
  "is_estimated_return_window": false,
  "return_deadline": "2025-11-28",
  "suggested_return_url": "https://www.nordstrom.com/returns",
  "items": [
    {"name": "DESIGNER DRESS - CLEARANCE", "price": 89.99},
    {"name": "HANDBAG - AS IS", "price": 59.99},
    {"name": "SHOES HEELS - FINAL SALE", "price": 44.99}
  ],
  "confidence_score": 100
}
```

---

## Example 7: UK Receipt (GBP Currency)

```
TESCO SUPERSTORE
High Street, London

ORGANIC MILK 2L                £2.50
BREAD WHOLEMEAL                £1.20
CHEDDAR CHEESE 400G            £3.99
FRESH SALMON 500G              £8.50

SUBTOTAL                      £16.19
VAT (20%)                      £3.24
TOTAL                         £19.43

VISA DEBIT ****4321
29/11/2025 15:30

30 day return policy
tesco.com/returns
```

**Expected Output:**
```json
{
  "merchant_name": "Unknown Store",
  "purchase_date": "2025-11-29",
  "currency": "GBP",
  "total_amount": 19.43,
  "return_window_days": 30,
  "is_estimated_return_window": false,
  "return_deadline": "2025-12-29",
  "suggested_return_url": "https://www.google.com/search?q=TESCO%20returns",
  "items": [
    {"name": "FRESH SALMON 500G", "price": 8.50},
    {"name": "CHEDDAR CHEESE 400G", "price": 3.99},
    {"name": "ORGANIC MILK 2L", "price": 2.50}
  ],
  "confidence_score": 100
}
```

---

## Example 8: Unknown Small Business

```
Joe's Hardware
123 Main Street
Small Town, USA

PAINT GALLON WHITE            $32.99
PAINT BRUSHES SET             $14.99
ROLLER TRAY KIT               $8.99
DROP CLOTH 9X12               $11.99

SUBTOTAL                      $68.96
TAX                            $5.52
TOTAL                         $74.48

CASH PAYMENT
11/29/2025
Thank you!
```

**Expected Output:**
```json
{
  "merchant_name": "Joe's Hardware",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 74.48,
  "return_window_days": 30,
  "is_estimated_return_window": true,
  "return_deadline": "2025-12-29",
  "suggested_return_url": "https://www.google.com/search?q=Joe%27s%20Hardware%20returns",
  "items": [
    {"name": "PAINT GALLON WHITE", "price": 32.99},
    {"name": "PAINT BRUSHES SET", "price": 14.99},
    {"name": "DROP CLOTH 9X12", "price": 11.99}
  ],
  "confidence_score": 100
}
```

---

## Example 9: Amazon Order (Online Receipt)

```
Amazon.com Order Receipt
Order #123-4567890-1234567

Ship to: John Smith
123 Main St, Anytown, USA

KINDLE PAPERWHITE              $139.99
USB CHARGING CABLE              $12.99
CASE FABRIC COVER               $29.99

Items:                         $182.97
Shipping:                        $0.00
Tax:                            $14.64
Order Total:                   $197.61

VISA ****5555
Order Date: November 15, 2025

Return window closes: December 15, 2025
amazon.com/returns
```

**Expected Output:**
```json
{
  "merchant_name": "Amazon",
  "purchase_date": "2025-11-15",
  "currency": "USD",
  "total_amount": 197.61,
  "return_window_days": 30,
  "is_estimated_return_window": true,
  "return_deadline": "2025-12-15",
  "suggested_return_url": "https://www.amazon.com/returns",
  "items": [
    {"name": "KINDLE PAPERWHITE", "price": 139.99},
    {"name": "CASE FABRIC COVER", "price": 29.99},
    {"name": "USB CHARGING CABLE", "price": 12.99}
  ],
  "confidence_score": 100
}
```

---

## Example 10: REI Receipt (Extended Return Policy)

```
REI Co-op
Adventure Outfitters
Store #789

HIKING BACKPACK 65L           $249.99
SLEEPING BAG 20°F             $189.99
CAMPING STOVE 2-BURNER        $129.99
WATER FILTER SYSTEM            $79.99

SUBTOTAL                      $649.96
TAX                            $58.50
MEMBER DIVIDEND EARNED        -$64.99
═══════════════════════════════════
TOTAL                         $643.47

MASTERCARD ****2468
Date: 11/29/2025

1 Year Return Policy
100% Satisfaction Guaranteed
rei.com/returns
```

**Expected Output:**
```json
{
  "merchant_name": "REI",
  "purchase_date": "2025-11-29",
  "currency": "USD",
  "total_amount": 643.47,
  "return_window_days": 365,
  "is_estimated_return_window": true,
  "return_deadline": "2026-11-29",
  "suggested_return_url": "https://www.rei.com/returns",
  "items": [
    {"name": "HIKING BACKPACK 65L", "price": 249.99},
    {"name": "SLEEPING BAG 20°F", "price": 189.99},
    {"name": "CAMPING STOVE 2-BURNER", "price": 129.99}
  ],
  "confidence_score": 100
}
```

---

## Testing Checklist

When testing the OCR extraction engine, verify:

- [ ] Merchant name is correctly normalized
- [ ] Date is converted to ISO 8601 format (YYYY-MM-DD)
- [ ] Currency is correctly detected
- [ ] Total amount matches the receipt
- [ ] Return window is extracted or estimated correctly
- [ ] `is_estimated_return_window` flag is accurate
- [ ] Return deadline is calculated correctly
- [ ] Suggested return URL is appropriate
- [ ] Top 3 most expensive items are extracted
- [ ] Items are sorted by price (descending)
- [ ] Confidence score reflects data quality
- [ ] Special cases (Final Sale, Clearance) return 0 days
- [ ] Unknown merchants default to 30 days

## Edge Cases to Test

1. **No date on receipt** → Should default to current date
2. **Partial date (no year)** → Should assume 2025
3. **Multiple date formats** → All should parse correctly
4. **Non-standard merchant names** → Should clean and normalize
5. **Final sale items** → Should return 0 day window
6. **Mixed currency symbols** → Should detect primary currency
7. **Missing total** → Should default to 0 or sum of items
8. **No items listed** → Should return empty items array
9. **More than 3 items** → Should return top 3 by price
10. **Handwritten receipts** → Low confidence score expected
