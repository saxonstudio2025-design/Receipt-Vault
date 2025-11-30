import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Receipt, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getReceipts, getArchivedReceipts } from "@/components/data/receipts";
import { type Receipt as ReceiptType } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/archive")({
  component: ArchivePage,
});

function ArchivePage() {
  const navigate = useNavigate();
  const [activeReceipts, setActiveReceipts] = useState<ReceiptType[]>([]);
  const [archivedReceipts, setArchivedReceipts] = useState<ReceiptType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReceipts();
  }, []);

  const loadReceipts = async () => {
    if (!isSupabaseConfigured()) {
      setIsLoading(false);
      return;
    }

    try {
      const [active, archived] = await Promise.all([
        getReceipts(),
        getArchivedReceipts(),
      ]);

      // Filter active receipts (exclude archived ones from the main list)
      const filteredActive = active.filter(r => r.lifecycleStatus !== 'archived');

      setActiveReceipts(filteredActive);
      setArchivedReceipts(archived);
    } catch (error) {
      console.error('Failed to load receipts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="border-b bg-white dark:bg-zinc-900 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/" })}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">Receipt Archive</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="active">
              Active ({activeReceipts.length})
            </TabsTrigger>
            <TabsTrigger value="archived">
              Archived ({archivedReceipts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active">
            {activeReceipts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-zinc-500">
                  <Receipt className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No active receipts</p>
                  <p className="text-sm mt-1">Scan a receipt to get started</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeReceipts.map(receipt => (
                  <ReceiptCard key={receipt.id} receipt={receipt} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="archived">
            {archivedReceipts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-zinc-500">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No archived receipts</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {archivedReceipts.map(receipt => (
                  <ReceiptCard key={receipt.id} receipt={receipt} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function ReceiptCard({ receipt }: { receipt: ReceiptType }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-semibold">{receipt.merchantName}</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {new Date(receipt.purchaseDate).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold">${receipt.totalAmount.toFixed(2)}</p>
            {receipt.returnDeadline && (
              <p className="text-xs text-zinc-500">
                Return by: {new Date(receipt.returnDeadline).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        {receipt.imageUrl && (
          <div className="mt-3">
            <img
              src={receipt.imageUrl}
              alt={receipt.merchantName}
              className="w-full h-32 object-cover rounded-lg"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
