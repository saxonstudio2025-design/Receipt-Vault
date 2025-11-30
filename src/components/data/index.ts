/**
 * Data Layer Index
 *
 * Central export point for all data access operations.
 * DO NOT MODIFY - Import from this file for all database operations.
 */

export {
  getReceipts,
  getReceipt,
  createReceipt,
  updateReceipt,
  deleteReceipt,
  getExpiringReceipts,
  getTotalSavings,
  markAsReturned,
  archiveReceipt,
  getArchivedReceipts,
} from './receipts';
