import { type Request, type Response } from 'express';
import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';

// Server-side environment variables
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Initialize clients
const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

const supabase = createClient(
  SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE_KEY || ''
);

// System prompt for GPT-4 Vision
const RECEIPT_EXTRACTION_PROMPT = `You are a receipt data extraction engine. Analyze the image.
Return a strict JSON object with:
{
  "merchant_name": "String (Clean Name)",
  "purchase_date": "YYYY-MM-DD",
  "total_amount": Number,
  "currency": "String (default USD)",
  "return_window_days": Integer (Estimate 30 if not found),
  "items": [{"name": "String", "price": Number}]
}
Output ONLY raw JSON.`;

export async function analyzeReceipt(req: Request, res: Response) {
  try {
    const { imagePath, receiptId } = req.body;

    if (!imagePath || !receiptId) {
      return res.status(400).json({ error: 'Missing imagePath or receiptId' });
    }

    console.log(`🤖 AI Processing Receipt: ${receiptId}`);

    // 1. Check user authentication and limits
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required' });
    }

    // Get the user from the authorization token
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid authentication token' });
    }

    // 2. Check user subscription status and scan limits
    const { data: userStatus, error: statusError } = await supabase
      .rpc('get_user_scan_status', { user_id: user.id });

    if (statusError || !userStatus || userStatus.length === 0) {
      console.error('User status fetch error:', statusError);
      return res.status(500).json({ error: 'Failed to fetch user status' });
    }

    const { is_pro, scans_this_month } = userStatus[0];

    // 3. The Gatekeeper Logic: Check if user has exceeded free tier limit
    if (!is_pro && scans_this_month >= 5) {
      return res.status(403).json({
        error: 'LIMIT_REACHED',
        message: 'You have used your 5 free scans.'
      });
    }

    // 4. Increment the scan counter
    const { error: incrementError } = await supabase.rpc('increment_scans', {
      user_id: user.id
    });

    if (incrementError) {
      console.error('Increment scans error:', incrementError);
      // Non-fatal: continue with analysis even if counter fails
    }

    // 5. Create a Temporary Signed URL (60 seconds validity)
    const { data: urlData, error: urlError } = await supabase
      .storage
      .from('receipts')
      .createSignedUrl(imagePath, 60);

    if (urlError) {
      throw new Error(`Signed URL Error: ${urlError.message}`);
    }

    const signedUrl = urlData.signedUrl;

    // 6. Send to OpenAI (GPT-4o-mini)
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: RECEIPT_EXTRACTION_PROMPT,
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Analyze this receipt." },
            { type: "image_url", image_url: { url: signedUrl } },
          ],
        },
      ],
      max_tokens: 500,
      response_format: { type: "json_object" }
    });

    // 7. Parse the AI Result
    const aiContent = response.choices[0]?.message?.content;
    if (!aiContent) {
      throw new Error('No response from OpenAI');
    }

    const result = JSON.parse(aiContent);

    // 8. Calculate Return Deadline
    const purchaseDate = result.purchase_date ? new Date(result.purchase_date) : new Date();
    const returnDays = result.return_window_days || 30;

    const deadline = new Date(purchaseDate);
    deadline.setDate(deadline.getDate() + returnDays);

    // 9. Update the Database
    const { error: updateError } = await supabase
      .from('receipts')
      .update({
        merchant_name: result.merchant_name,
        purchase_date: result.purchase_date,
        total_amount: result.total_amount,
        return_window_days: returnDays,
        return_deadline: deadline.toISOString(),
        ai_analysis_raw: result,
        status: 'completed'
      })
      .eq('id', receiptId);

    if (updateError) {
      throw new Error(`DB Update Error: ${updateError.message}`);
    }

    console.log("✅ Receipt Analysis Complete!");

    return res.json({ success: true, data: result });

  } catch (error) {
    console.error("❌ API Error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: errorMessage });
  }
}
