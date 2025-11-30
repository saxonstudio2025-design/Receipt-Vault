# Receipt Analysis API Setup Guide

This guide explains how to set up and use the server-side receipt analysis API that uses OpenAI GPT-4 Vision and Supabase.

## 📋 Overview

The receipt analysis system consists of two parts:
1. **Frontend (Vite + React)** - Handles file upload and displays results
2. **Backend API (Express + TypeScript)** - Processes receipts with GPT-4 Vision and updates Supabase

## 🔑 Environment Variables

Update your `.env.local` file with the following credentials:

```bash
# Supabase Configuration (Client-side - uses anon key)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Server-side Supabase (Service Role Key - NEVER expose to client)
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# OpenAI API Key (for GPT-4 Vision receipt analysis)
OPENAI_API_KEY=sk-proj-your_openai_api_key_here

# Server Port (optional, defaults to 3001)
PORT=3001
```

### Where to Get API Keys:

1. **Supabase Keys**:
   - Go to your Supabase project dashboard
   - Navigate to Settings → API
   - Copy `URL`, `anon/public key`, and `service_role key`

2. **OpenAI API Key**:
   - Visit https://platform.openai.com/api-keys
   - Create a new secret key
   - Copy the key (starts with `sk-proj-...`)

## 🚀 Running the Application

### Option 1: Run Both Frontend and Backend Together

```bash
npm run dev:full
```

This starts:
- Frontend on `http://localhost:3000`
- Backend API on `http://localhost:3001`

### Option 2: Run Separately

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - Backend API:**
```bash
npm run server
```

## 📡 API Endpoints

### POST /api/analyze

Analyzes a receipt image using GPT-4 Vision and updates the database.

**Request:**
```json
{
  "imagePath": "user-id/timestamp.jpg",
  "receiptId": "uuid-of-receipt-record"
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "merchant_name": "Target",
    "purchase_date": "2025-11-29",
    "total_amount": 45.67,
    "currency": "USD",
    "return_window_days": 90,
    "items": [
      { "name": "Product Name", "price": 12.34 }
    ]
  }
}
```

**Response (Error):**
```json
{
  "error": "Error message here"
}
```

### GET /api/health

Health check endpoint to verify the API is running.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-11-29T12:00:00.000Z"
}
```

## 🔄 How It Works

1. **User Uploads Receipt**:
   - Frontend captures image via camera
   - Converts base64 to blob
   - Uploads to Supabase Storage bucket `receipts`
   - Creates database entry with `status: 'processing'`

2. **Trigger AI Analysis**:
   - Frontend calls `POST /api/analyze` with image path and receipt ID
   - Backend creates temporary signed URL (60 seconds)
   - Sends image to OpenAI GPT-4o-mini with extraction prompt

3. **Process Results**:
   - Backend receives structured JSON from GPT-4 Vision
   - Calculates return deadline (purchase_date + return_window_days)
   - Updates database with extracted data
   - Sets `status: 'completed'`

4. **Display Results**:
   - Frontend refreshes data
   - Shows updated receipt with merchant name, amount, and deadline

## 🗄️ Database Schema

The API updates the following fields in the `receipts` table:

```sql
receipts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  image_url TEXT NOT NULL,
  merchant_name TEXT,
  purchase_date DATE,
  total_amount DECIMAL(10,2),
  currency TEXT,
  return_deadline TIMESTAMP,
  return_window_days INTEGER,
  ai_analysis_raw JSONB,
  status TEXT ('processing' | 'completed' | 'manual_review'),
  lifecycle_status TEXT ('active' | 'returned' | 'expired' | 'archived')
)
```

## 🔒 Security Notes

1. **Service Role Key**: The `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security (RLS). Only use it server-side.

2. **OpenAI API Key**: Keep your `OPENAI_API_KEY` secret. Never expose it in client-side code.

3. **CORS**: The backend currently allows all origins. In production, restrict CORS to your frontend domain:
   ```typescript
   app.use(cors({
     origin: 'https://your-production-domain.com'
   }));
   ```

4. **Rate Limiting**: Consider adding rate limiting to prevent abuse:
   ```bash
   npm install express-rate-limit
   ```

## 💰 Cost Estimate

- **OpenAI GPT-4o-mini**: ~$0.01 per receipt analysis
- **Supabase Storage**: Free tier includes 1GB storage
- **Supabase Database**: Free tier includes 500MB database

## 🐛 Troubleshooting

### API Returns 400 "Missing imagePath or receiptId"
- Ensure frontend is passing both `imagePath` and `receiptId` in request body

### API Returns "Signed URL Error"
- Check `SUPABASE_SERVICE_ROLE_KEY` is correct
- Verify the image exists in the `receipts` storage bucket

### API Returns "No response from OpenAI"
- Check `OPENAI_API_KEY` is valid
- Ensure you have credits in your OpenAI account
- Verify the signed URL is accessible (try opening it in browser)

### Frontend Can't Connect to API
- Ensure backend server is running on port 3001
- Check CORS settings if running on different domains
- Verify the API URL in frontend code matches your backend port

## 📚 Tech Stack

- **Backend**: Express.js + TypeScript
- **Runtime**: tsx (TypeScript execution)
- **AI**: OpenAI GPT-4o-mini (Vision)
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage
- **Frontend**: Vite + React 19

## 🔄 Development Workflow

1. Make changes to server code in `server/` directory
2. tsx will auto-restart on file changes
3. Test API endpoints using browser or curl
4. Update frontend to use new API features

## 📝 Example curl Commands

**Health Check:**
```bash
curl http://localhost:3001/api/health
```

**Analyze Receipt:**
```bash
curl -X POST http://localhost:3001/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "imagePath": "user-id/1234567890.jpg",
    "receiptId": "uuid-here"
  }'
```
