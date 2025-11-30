import { type Receipt, type ReceiptItem, type ReceiptWithItems } from './types';

const RECEIPTS_KEY = 'receipt-vault-receipts';
const ITEMS_KEY = 'receipt-vault-items';

// Helper to parse dates from JSON
function parseReceipt(receipt: Receipt): Receipt {
  return {
    ...receipt,
    purchaseDate: new Date(receipt.purchaseDate),
    createdAt: new Date(receipt.createdAt),
  };
}

function parseItem(item: ReceiptItem): ReceiptItem {
  return {
    ...item,
    returnDeadline: new Date(item.returnDeadline),
    warrantyExpiry: item.warrantyExpiry ? new Date(item.warrantyExpiry) : undefined,
    createdAt: new Date(item.createdAt),
  };
}

// Receipt operations
export function getReceipts(): Receipt[] {
  const data = localStorage.getItem(RECEIPTS_KEY);
  if (!data) return [];
  return JSON.parse(data).map(parseReceipt);
}

export function getReceipt(id: string): Receipt | undefined {
  const receipts = getReceipts();
  return receipts.find(r => r.id === id);
}

export function saveReceipt(receipt: Receipt): void {
  const receipts = getReceipts();
  const index = receipts.findIndex(r => r.id === receipt.id);
  if (index >= 0) {
    receipts[index] = receipt;
  } else {
    receipts.push(receipt);
  }
  localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
}

export function deleteReceipt(id: string): void {
  const receipts = getReceipts().filter(r => r.id !== id);
  localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));

  // Also delete associated items
  const items = getItems().filter(i => i.receiptId !== id);
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

// Item operations
export function getItems(): ReceiptItem[] {
  const data = localStorage.getItem(ITEMS_KEY);
  if (!data) return [];
  return JSON.parse(data).map(parseItem);
}

export function getItem(id: string): ReceiptItem | undefined {
  const items = getItems();
  return items.find(i => i.id === id);
}

export function getItemsByReceipt(receiptId: string): ReceiptItem[] {
  return getItems().filter(i => i.receiptId === receiptId);
}

export function saveItem(item: ReceiptItem): void {
  const items = getItems();
  const index = items.findIndex(i => i.id === item.id);
  if (index >= 0) {
    items[index] = item;
  } else {
    items.push(item);
  }
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export function deleteItem(id: string): void {
  const items = getItems().filter(i => i.id !== id);
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

// Combined operations
export function getReceiptsWithItems(): ReceiptWithItems[] {
  const receipts = getReceipts();
  const items = getItems();

  return receipts.map(receipt => ({
    ...receipt,
    items: items.filter(item => item.receiptId === receipt.id),
  }));
}

export function getReceiptWithItems(id: string): ReceiptWithItems | undefined {
  const receipt = getReceipt(id);
  if (!receipt) return undefined;

  return {
    ...receipt,
    items: getItemsByReceipt(id),
  };
}

// Query operations
export function getExpiringItems(daysAhead: number = 7): ReceiptItem[] {
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);

  return getItems()
    .filter(item => item.status === 'active')
    .filter(item => {
      const deadline = new Date(item.returnDeadline);
      return deadline >= now && deadline <= futureDate;
    })
    .sort((a, b) => new Date(a.returnDeadline).getTime() - new Date(b.returnDeadline).getTime());
}

export function getTotalSavings(): number {
  return getItems()
    .filter(item => item.status === 'returned')
    .reduce((sum, item) => sum + item.price, 0);
}

export function getDaysUntilDeadline(deadline: Date): number {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const diffTime = deadlineDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}
