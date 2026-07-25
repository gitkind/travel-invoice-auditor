export interface LineItem {
  id: string;
  description: string;
  category: 'Flight' | 'Hotel' | 'Car Rental' | 'Transfer' | 'Tour/Activity' | 'Tax/Fee' | 'Other';
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  bookingRef?: string;
  serviceDate?: string;
}

export interface ExtractedInvoice {
  id: string;
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  bookingRef?: string;
  passengerOrGuestName?: string;
  lineItems: LineItem[];
  rawTextNotes?: string;
  confidenceScore?: number;
}

export interface BookingMasterRow {
  bookingRef: string;
  passengerName: string;
  vendorName: string;
  category: 'Flight' | 'Hotel' | 'Car Rental' | 'Transfer' | 'Tour/Activity' | 'Other';
  serviceDate: string;
  expectedBaseAmount: number;
  expectedTaxAmount: number;
  expectedTotalAmount: number;
  status: 'Confirmed' | 'Pending' | 'Cancelled';
  notes?: string;
}

export type DiscrepancyType = 
  | 'TOTAL_MISMATCH'
  | 'TAX_MISMATCH'
  | 'SUBTOTAL_MISMATCH'
  | 'VENDOR_MISMATCH'
  | 'DATE_MISMATCH'
  | 'PASSENGER_MISMATCH'
  | 'UNMATCHED_REF'
  | 'LINE_ITEM_UNRECOGNIZED'
  | 'LINE_ITEM_OVERCHARGE';

export interface Discrepancy {
  id: string;
  type: DiscrepancyType;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  extractedValue: string | number;
  expectedValue: string | number;
  varianceAmount?: number;
  description: string;
}

export interface ReconciliationResult {
  matchedBooking: BookingMasterRow | null;
  status: 'PERFECT_MATCH' | 'DISCREPANCY_FOUND' | 'UNMATCHED';
  totalVariance: number;
  discrepancies: Discrepancy[];
  lineItemComparisons: {
    extractedItem: LineItem;
    status: 'MATCH' | 'OVERCHARGE' | 'UNEXPECTED' | 'PRICE_DIFF';
    expectedAmount?: number;
    variance?: number;
  }[];
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  filename: string;
  extractedInvoice: ExtractedInvoice;
  reconciliation: ReconciliationResult;
  userStatus: 'APPROVED' | 'FLAGGED' | 'PENDING';
}

export interface SampleInvoicePreset {
  id: string;
  title: string;
  vendor: string;
  scenario: string;
  filename: string;
  previewUrl?: string;
  mockBase64: string;
  expectedExtraction: ExtractedInvoice;
}
