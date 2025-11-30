import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Camera, AlertCircle, Package, Crown } from "lucide-react";
import { getTotalSavings, getExpiringReceipts, getReceipts } from "@/components/data/receipts";
import { type Receipt } from "@/lib/types";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import SmartScan from "@/components/SmartScan";
import { UpgradeButton } from "@/components/UpgradeButton";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const router = useRouter();
  const [totalSavings, setTotalSavings] = useState(0);
  const [expiringItems, setExpiringItems] = useState<Receipt[]>([]);
  const [recentScans, setRecentScans] = useState<Receipt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!isSupabaseConfigured()) {
      setIsLoading(false);
      return;
    }

    try {
      const [savings, expiring, allReceipts] = await Promise.all([
        getTotalSavings(),
        getExpiringReceipts(7),
        getReceipts(),
      ]);
      setTotalSavings(savings);
      setExpiringItems(expiring);
      setRecentScans(allReceipts.slice(0, 3)); // Get 3 most recent receipts
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateToCheck = new Date(date);

    if (dateToCheck.toDateString() === today.toDateString()) {
      return 'Today';
    }
    if (dateToCheck.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }

    return dateToCheck.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDaysUntilDeadline = (deadline: Date | undefined): number => {
    if (!deadline) return 0;
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // THE COMPLETED UPLOAD FUNCTION
  const handleScanComplete = async (base64Image: string) => {
    try {
      console.log("1. Starting Upload Process...");

      // A. Get Current User (Required for the Security Policy we wrote earlier)
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert("Please log in to save receipts.");
        setIsCameraOpen(false);
        return;
      }

      // B. Convert the Camera's Base64 string to a real File object
      // (This is a necessary hack because browsers handle camera data as text strings)
      const res = await fetch(base64Image);
      const blob = await res.blob();
      const fileExt = 'jpg';
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`; // Matches our SQL Policy!

      // C. Upload to Supabase Storage
      console.log("2. Uploading to Storage Bucket...");
      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(filePath, blob, { contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      // D. Get the Public/Private URL
      // Since it's a private bucket, we just need the path to give to the server later
      const storagePath = `receipts/${filePath}`;

      // E. Create Database Entry
      console.log("3. Creating Database Record...");
      const { data: insertData, error: dbError } = await supabase
        .from('receipts')
        .insert({
          user_id: user.id,
          image_url: storagePath,
          status: 'processing',
          merchant_name: 'Scanning...',
          total_amount: 0.00,
          lifecycle_status: 'active'
        })
        .select()
        .single();

      if (dbError) throw dbError;
      if (!insertData) throw new Error('No data returned from insert');

      console.log("SUCCESS! Receipt Saved:", insertData);

      // F. Trigger the AI
      const receiptId = (insertData as { id: string }).id;
      const response = await fetch('http://localhost:3001/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receiptId: receiptId,      // The ID of the row we just created
          imagePath: filePath // The path inside the bucket (user_id/filename.jpg)
        })
      });

      // Check for 403 - user ran out of free scans
      if (response.status === 403) {
        alert("You ran out of free scans!");
        router.navigate({ to: '/pricing' });
        setIsCameraOpen(false);
        return;
      }

      alert("Receipt saved! AI is analyzing it in the background.");

      // Reload data to show new receipt
      await loadData();

      setIsCameraOpen(false);

    } catch (error) {
      console.error("Upload Failed:", error instanceof Error ? error.message : error);
      alert("Error saving receipt. Check console.");
      setIsCameraOpen(false);
    }
  };

  return (
    <>
      <SmartScan
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleScanComplete}
      />
      <main className="min-h-screen bg-gray-50 pb-24 relative font-sans">

      {/* 1. TOP HEADER & SAVINGS CARD */}
      <div className="bg-white p-6 pb-8 rounded-b-[40px] shadow-sm relative z-10">
        <div className="flex justify-between items-center mb-6">
          {/* Logo Placement */}
          <div className="flex items-center gap-3">
            {/* The Image Container */}
            <div className="w-12 h-12 relative filter drop-shadow-md">
              <img
                src="/logo.png"
                alt="Receipt Vault Logo"
                className="w-full h-full object-contain"
              />
            </div>

            {/* The Text Brand Name */}
            <span className="font-bold text-slate-800 text-xl tracking-tight leading-none">
              Receipt<span className="text-emerald-500">Vault</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/pricing">
              <UpgradeButton variant="outline" size="sm" className="text-xs">
                <Crown className="h-3 w-3 mr-1" />
                Pro
              </UpgradeButton>
            </Link>
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
              <span className="text-sm font-semibold">JD</span>
            </div>
          </div>
        </div>

        {/* The "Total Saved" Hero Card with Glassmorphism */}
        <div className="relative overflow-hidden bg-emerald-500 rounded-3xl p-6 shadow-xl shadow-emerald-200 text-white">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-black opacity-5 rounded-full -ml-5 -mb-5 blur-xl"></div>

          <p className="text-emerald-50 text-sm font-medium mb-1">Total Saved This Year</p>
          <h1 className="text-4xl font-bold mb-4">${totalSavings.toFixed(2)}</h1>

          <div className="flex gap-2">
            <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium flex items-center">
              + ${totalSavings > 0 ? (totalSavings * 0.1).toFixed(2) : '0.00'} this month
            </div>
          </div>
        </div>
      </div>

      {/* 2. URGENCY SECTION (Horizontal Scroll) */}
      <div className="mt-6 px-6">
        <div className="flex justify-between items-end mb-4">
          <h2 className="text-slate-800 font-bold text-lg">Expiring Soon</h2>
          <Link to="/archive">
            <span className="text-emerald-600 text-xs font-semibold hover:underline">View All</span>
          </Link>
        </div>

        {isLoading ? (
          <div className="min-w-[160px] bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="h-24 bg-gray-100 rounded-xl mb-3 animate-pulse"></div>
            <div className="h-4 bg-gray-100 rounded animate-pulse mb-2"></div>
            <div className="h-6 bg-gray-100 rounded animate-pulse"></div>
          </div>
        ) : expiringItems.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
            <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm">No expiring items</p>
            <p className="text-gray-400 text-xs mt-1">Scan a receipt to get started</p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {expiringItems.map((item) => {
              const daysLeft = getDaysUntilDeadline(item.returnDeadline);
              return (
                <div key={item.id} className="min-w-[160px] bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex-shrink-0">
                  <div className="h-24 bg-gray-100 rounded-xl mb-3 relative overflow-hidden flex items-center justify-center text-gray-400">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.merchantName} className="w-full h-full object-cover" />
                    ) : (
                      <Package size={32} />
                    )}
                  </div>
                  <h3 className="font-bold text-slate-700 text-sm truncate">{item.merchantName}</h3>
                  <div className="mt-2 flex items-center gap-1.5 text-red-500 bg-red-50 px-2 py-1 rounded-lg w-fit">
                    <AlertCircle size={12} />
                    <span className="text-xs font-bold">{daysLeft} Days left</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. RECENT SCANS LIST */}
      <div className="mt-2 px-6">
        <h2 className="text-slate-800 font-bold text-lg mb-4">Recent Scans</h2>
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm animate-pulse">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 w-16 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                  <div className="h-4 w-16 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : recentScans.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-gray-100 text-center">
            <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 text-sm">No scans yet</p>
            <p className="text-gray-400 text-xs mt-1">Tap the camera button to start</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {recentScans.map((scan) => (
              <div key={scan.id} className="bg-white p-4 rounded-2xl border border-gray-100 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                    <Package size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{scan.merchantName}</p>
                    <p className="text-xs text-gray-400">{formatDate(scan.purchaseDate)}</p>
                  </div>
                </div>
                <span className="font-bold text-slate-700">${scan.totalAmount.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. FLOATING ACTION BUTTON (The Camera) */}
      <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
        <button
          onClick={() => setIsCameraOpen(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white w-16 h-16 rounded-full flex items-center justify-center shadow-2xl shadow-slate-400 transition-all active:scale-95 border-4 border-gray-50"
        >
          <Camera size={28} />
        </button>
      </div>

    </main>
    </>
  );
}
