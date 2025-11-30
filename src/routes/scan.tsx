import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Camera, X, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Receipt } from "@/lib/types";
import { extractReceiptData } from "@/lib/ocr-extraction";
import { captureImageFromVideo, compressImage } from "@/lib/image-capture";
import { isOpenAIConfigured } from "@/lib/openai-service";
import { uploadReceiptImage } from "@/lib/storage-upload";
import { createReceipt } from "@/components/data/receipts";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import SmartScan from "@/components/SmartScan";

export const Route = createFileRoute("/scan")({
  component: ScanPage,
});

function ScanPage() {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [ocrMode, setOcrMode] = useState<'gpt4' | 'mock'>('mock');
  const [showSmartScan, setShowSmartScan] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Check OCR configuration on mount
  useEffect(() => {
    setOcrMode(isOpenAIConfigured() ? 'gpt4' : 'mock');
  }, []);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    setShowSmartScan(true);
  };

  const handleSmartScanCapture = async (imageSrc: string) => {
    setIsProcessing(true);

    try {
      // Check if Supabase is configured
      if (!isSupabaseConfigured()) {
        alert('Supabase is not configured. Please set up your Supabase credentials.');
        setIsProcessing(false);
        return;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('You must be logged in to upload receipts.');
        setIsProcessing(false);
        return;
      }

      // Compress image
      const compressedImage = await compressImage(imageSrc, 0.7);

      // Convert base64 to File object for upload
      const blob = await fetch(compressedImage).then(r => r.blob());
      const file = new File([blob], `receipt-${Date.now()}.jpg`, { type: 'image/jpeg' });

      // Upload to Supabase Storage
      const uploadResult = await uploadReceiptImage(file, user.id);

      if (!uploadResult.success || !uploadResult.url) {
        throw new Error(uploadResult.error || 'Upload failed');
      }

      console.log('Upload successful:', uploadResult);

      // Run OCR extraction
      const ocrResult = await extractReceiptData(compressedImage);

      // Create receipt data from OCR result
      const receiptData: Partial<Receipt> = {
        merchantName: ocrResult.merchant_name,
        purchaseDate: new Date(ocrResult.purchase_date),
        totalAmount: ocrResult.total_amount,
        currency: ocrResult.currency,
        returnWindowDays: ocrResult.return_window_days,
        returnDeadline: new Date(ocrResult.return_deadline),
        suggestedReturnUrl: ocrResult.suggested_return_url,
        aiAnalysisRaw: ocrResult,
      };

      // Save to Supabase database with the uploaded image URL
      await createReceipt(receiptData, user.id, uploadResult.path!);

      setIsProcessing(false);
      navigate({ to: "/" });
    } catch (error) {
      console.error('Receipt processing failed:', error);
      alert('Failed to process receipt. Please try again or use manual entry.');
      setIsProcessing(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsScanning(false);
  };

  const captureReceipt = async () => {
    if (!videoRef.current) return;

    setIsProcessing(true);

    try {
      // Check if Supabase is configured
      if (!isSupabaseConfigured()) {
        alert('Supabase is not configured. Please set up your Supabase credentials.');
        setIsProcessing(false);
        return;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('You must be logged in to upload receipts.');
        setIsProcessing(false);
        return;
      }

      // Capture image from video
      const imageDataUrl = captureImageFromVideo(videoRef.current);
      if (!imageDataUrl) {
        throw new Error('Failed to capture image');
      }

      // Compress image
      const compressedImage = await compressImage(imageDataUrl, 0.7);

      // Convert base64 to File object for upload
      const blob = await fetch(compressedImage).then(r => r.blob());
      const file = new File([blob], `receipt-${Date.now()}.jpg`, { type: 'image/jpeg' });

      // Upload to Supabase Storage
      // CRITICAL: user.id is the FIRST folder in the path
      const uploadResult = await uploadReceiptImage(file, user.id);

      if (!uploadResult.success || !uploadResult.url) {
        throw new Error(uploadResult.error || 'Upload failed');
      }

      console.log('Upload successful:', uploadResult);

      // Run OCR extraction
      const ocrResult = await extractReceiptData(compressedImage);

      // Create receipt data from OCR result
      const receiptData: Partial<Receipt> = {
        merchantName: ocrResult.merchant_name,
        purchaseDate: new Date(ocrResult.purchase_date),
        totalAmount: ocrResult.total_amount,
        currency: ocrResult.currency,
        returnWindowDays: ocrResult.return_window_days,
        returnDeadline: new Date(ocrResult.return_deadline),
        suggestedReturnUrl: ocrResult.suggested_return_url,
        aiAnalysisRaw: ocrResult,
      };

      // Save to Supabase database with the uploaded image URL
      await createReceipt(receiptData, user.id, uploadResult.path!);

      stopCamera();
      setIsProcessing(false);
      navigate({ to: "/" });
    } catch (error) {
      console.error('Receipt processing failed:', error);
      alert('Failed to process receipt. Please try again or use manual entry.');
      setIsProcessing(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      // Check if Supabase is configured
      if (!isSupabaseConfigured()) {
        alert('Supabase is not configured. Please set up your Supabase credentials.');
        return;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('You must be logged in to create receipts.');
        return;
      }

      const purchaseDate = new Date(formData.get("purchaseDate") as string);
      const returnDays = parseInt(formData.get("returnDays") as string);

      const receiptData: Partial<Receipt> = {
        merchantName: formData.get("merchantName") as string,
        purchaseDate,
        totalAmount: parseFloat(formData.get("totalAmount") as string),
        returnWindowDays: returnDays,
        returnDeadline: new Date(purchaseDate.getTime() + returnDays * 24 * 60 * 60 * 1000),
        lifecycleStatus: "active",
      };

      // For manual entry, we create a placeholder image path
      // In a real implementation, you'd allow users to upload an image
      const placeholderImagePath = `${user.id}/manual-entry-${Date.now()}.txt`;

      // Save to Supabase database
      await createReceipt(receiptData, user.id, placeholderImagePath);

      navigate({ to: "/" });
    } catch (error) {
      console.error('Failed to create receipt:', error);
      alert('Failed to create receipt. Please try again.');
    }
  };

  if (showManualEntry) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-4">
        <div className="container mx-auto max-w-lg py-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">Manual Entry</h1>
            <Button variant="ghost" size="icon" onClick={() => setShowManualEntry(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          <Card className="p-6">
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <Label htmlFor="merchantName">Store Name</Label>
                <Input id="merchantName" name="merchantName" required placeholder="Target, Walmart, etc." />
              </div>

              <div>
                <Label htmlFor="purchaseDate">Purchase Date</Label>
                <Input id="purchaseDate" name="purchaseDate" type="date" required />
              </div>

              <div>
                <Label htmlFor="productName">Product Name</Label>
                <Input id="productName" name="productName" required placeholder="Wireless Headphones" />
              </div>

              <div>
                <Label htmlFor="price">Price</Label>
                <Input id="price" name="price" type="number" step="0.01" required placeholder="29.99" />
              </div>

              <div>
                <Label htmlFor="totalAmount">Total Receipt Amount</Label>
                <Input id="totalAmount" name="totalAmount" type="number" step="0.01" required placeholder="156.47" />
              </div>

              <div>
                <Label htmlFor="returnDays">Return Window (days)</Label>
                <Input id="returnDays" name="returnDays" type="number" required defaultValue="30" />
              </div>

              <Button type="submit" className="w-full">
                Save Receipt
              </Button>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <SmartScan
        isOpen={showSmartScan}
        onClose={() => setShowSmartScan(false)}
        onCapture={handleSmartScanCapture}
      />
      <div className="min-h-screen bg-black">
      {isScanning ? (
        <div className="relative h-screen w-screen">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Guide Overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-[90%] max-w-md aspect-[3/4]">
              <div className="absolute inset-0 border-4 border-white border-dashed rounded-lg opacity-50"></div>
              <div className="absolute -top-16 left-0 right-0 text-center space-y-2">
                <p className="text-white text-lg font-medium drop-shadow-lg">
                  {isProcessing
                    ? (ocrMode === 'gpt4' ? "GPT-4 Vision analyzing..." : "Processing receipt...")
                    : "Position receipt within frame"}
                </p>
                {!isProcessing && (
                  <p className="text-white/70 text-sm drop-shadow-lg">
                    {ocrMode === 'gpt4' ? '✨ AI-powered extraction' : '📝 Mock data mode'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex items-center justify-between mb-6">
              <Button variant="ghost" size="icon" onClick={stopCamera} className="text-white">
                <X className="h-6 w-6" />
              </Button>
            </div>

            <div className="flex flex-col items-center gap-4">
              <Button
                size="lg"
                onClick={captureReceipt}
                disabled={isProcessing}
                className="h-20 w-20 rounded-full bg-white hover:bg-zinc-200 text-black"
              >
                {isProcessing ? (
                  <Loader2 className="h-8 w-8 animate-spin" />
                ) : (
                  <Camera className="h-8 w-8" />
                )}
              </Button>

              <Button
                variant="link"
                className="text-white"
                onClick={() => {
                  stopCamera();
                  setShowManualEntry(true);
                }}
              >
                Manual Entry
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gradient-to-br from-zinc-900 to-black">
          <div className="text-center mb-8">
            <FileText className="h-20 w-20 mx-auto mb-4 text-white" />
            <h1 className="text-3xl font-bold text-white mb-2">Scan Receipt</h1>
            <p className="text-zinc-400 mb-2">
              Use your camera to automatically extract receipt data
            </p>
            {ocrMode === 'gpt4' ? (
              <p className="text-green-400 text-sm">✨ GPT-4 Vision enabled</p>
            ) : (
              <p className="text-amber-400 text-sm">📝 Using mock data (configure OpenAI key for real OCR)</p>
            )}
          </div>

          <div className="space-y-3">
            <Button size="lg" onClick={startCamera} className="w-64">
              <Camera className="h-5 w-5 mr-2" />
              Start Camera
            </Button>

            <Button size="lg" variant="outline" onClick={() => setShowManualEntry(true)} className="w-64">
              <FileText className="h-5 w-5 mr-2" />
              Manual Entry
            </Button>

            <Button size="lg" variant="ghost" onClick={() => navigate({ to: "/" })} className="w-64 text-white">
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
