import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, ShieldCheck, Package, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getItem, saveItem, getDaysUntilDeadline, getReceipt } from "@/lib/storage";
import { type ReceiptItem, type Receipt } from "@/lib/types";

export const Route = createFileRoute("/item/$itemId")({
  component: ItemDetailPage,
});

function ItemDetailPage() {
  const { itemId } = Route.useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<ReceiptItem | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    const loadedItem = getItem(itemId);
    if (loadedItem) {
      setItem(loadedItem);
      const loadedReceipt = getReceipt(loadedItem.receiptId);
      if (loadedReceipt) {
        setReceipt(loadedReceipt);
      }
    }
  }, [itemId]);

  const handleMarkAsReturned = () => {
    if (!item) return;
    const updatedItem = { ...item, status: "returned" as const };
    saveItem(updatedItem);
    navigate({ to: "/" });
  };

  const handleArchive = () => {
    if (!item) return;
    const updatedItem = { ...item, status: "archived" as const };
    saveItem(updatedItem);
    navigate({ to: "/" });
  };

  const handleGenerateLabel = () => {
    if (!item || !receipt) return;

    const labelContent = `
RETURN LABEL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

From: Your Name
      123 Main St
      City, State 12345

To:   ${receipt.merchantName}
      Returns Department


Item: ${item.productName}
Price: $${item.price.toFixed(2)}
Purchase Date: ${new Date(receipt.purchaseDate).toLocaleDateString()}

Return Authorization: RET-${item.id.slice(-8).toUpperCase()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Please include this label with your return shipment.
Return must be postmarked by: ${new Date(item.returnDeadline).toLocaleDateString()}
    `.trim();

    const blob = new Blob([labelContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `return-label-${item.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!item || !receipt) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <p className="text-zinc-500">Item not found</p>
      </div>
    );
  }

  const daysLeft = getDaysUntilDeadline(item.returnDeadline);
  const purchaseDate = new Date(receipt.purchaseDate);
  const returnDeadline = new Date(item.returnDeadline);
  const warrantyExpiry = item.warrantyExpiry ? new Date(item.warrantyExpiry) : null;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="border-b bg-white dark:bg-zinc-900 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/" })}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">Item Details</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Product Header */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <div className="w-24 h-24 rounded-lg bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center overflow-hidden flex-shrink-0">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                ) : (
                  <Package className="h-10 w-10 text-zinc-400" />
                )}
              </div>

              <div className="flex-1">
                <h2 className="text-2xl font-bold mb-2">{item.productName}</h2>
                <p className="text-xl text-zinc-600 dark:text-zinc-400 mb-2">${item.price.toFixed(2)}</p>
                <p className="text-sm text-zinc-500">{receipt.merchantName}</p>
                <p className="text-sm text-zinc-500">
                  Purchased {purchaseDate.toLocaleDateString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Countdown Timer */}
        {item.status === "active" && daysLeft >= 0 && (
          <Card className="mb-6 border-2 border-red-500">
            <CardContent className="p-6 text-center">
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">Return Window</p>
              <div className="text-5xl font-bold text-red-600 dark:text-red-500 mb-2">
                {daysLeft}
              </div>
              <p className="text-lg text-zinc-700 dark:text-zinc-300">
                {daysLeft === 0 ? "Last Day" : daysLeft === 1 ? "Day Left" : "Days Left"}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Timeline */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <TimelineItem
              icon={<Calendar className="h-5 w-5" />}
              label="Purchase Date"
              date={purchaseDate}
              isPast
            />
            <TimelineItem
              icon={<Package className="h-5 w-5" />}
              label="Return Deadline"
              date={returnDeadline}
              isDeadline
              daysLeft={daysLeft}
            />
            {warrantyExpiry && (
              <TimelineItem
                icon={<ShieldCheck className="h-5 w-5" />}
                label="Warranty Expiry"
                date={warrantyExpiry}
              />
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        {item.status === "active" && (
          <div className="space-y-3">
            <Button onClick={handleGenerateLabel} className="w-full" size="lg">
              <Printer className="h-5 w-5 mr-2" />
              Generate Return Label
            </Button>

            <Button onClick={handleMarkAsReturned} variant="outline" className="w-full" size="lg">
              Mark as Returned
            </Button>

            <Button onClick={handleArchive} variant="ghost" className="w-full">
              Archive Receipt
            </Button>
          </div>
        )}

        {item.status === "returned" && (
          <Card className="border-green-500">
            <CardContent className="p-6 text-center">
              <Badge variant="default" className="bg-green-600 mb-2">
                Returned
              </Badge>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                This item has been marked as returned
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function TimelineItem({
  icon,
  label,
  date,
  isPast = false,
  isDeadline = false,
  daysLeft,
}: {
  icon: React.ReactNode;
  label: string;
  date: Date;
  isPast?: boolean;
  isDeadline?: boolean;
  daysLeft?: number;
}) {
  return (
    <div className="flex items-start gap-4">
      <div
        className={`p-3 rounded-full ${
          isPast
            ? "bg-zinc-200 dark:bg-zinc-800"
            : isDeadline && daysLeft !== undefined && daysLeft <= 3
            ? "bg-red-100 dark:bg-red-950 text-red-600"
            : "bg-blue-100 dark:bg-blue-950 text-blue-600"
        }`}
      >
        {icon}
      </div>
      <div className="flex-1">
        <h4 className="font-semibold">{label}</h4>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {date.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
        {isDeadline && daysLeft !== undefined && daysLeft >= 0 && (
          <p className="text-xs text-zinc-500 mt-1">
            {daysLeft === 0 ? "Today" : `${daysLeft} days from now`}
          </p>
        )}
      </div>
    </div>
  );
}
