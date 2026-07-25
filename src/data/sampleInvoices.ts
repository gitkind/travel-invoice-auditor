import { SampleInvoicePreset } from '../types';

export const SAMPLE_INVOICE_PRESETS: SampleInvoicePreset[] = [
  {
    id: 'sample-skyline-overcharge',
    title: 'Skyline Airways (Fuel Surcharge Overcharge)',
    vendor: 'Skyline Airways',
    scenario: '🚨 DISCREPANCY: Invoiced $1,375.00 vs Booking Master Expected $1,200.00 (Unapproved $175 Fuel Surcharge added)',
    filename: 'Invoice_SK984210_SkylineAirways.pdf',
    mockBase64: '',
    expectedExtraction: {
      id: 'inv-sk-984210',
      vendorName: 'Skyline Airways',
      invoiceNumber: 'INV-2026-984210',
      invoiceDate: '2026-08-12',
      currency: 'USD',
      subtotal: 1225.00,
      taxAmount: 150.00,
      totalAmount: 1375.00,
      bookingRef: 'SK-984210',
      passengerOrGuestName: 'Sarah Jenkins',
      rawTextNotes: 'Skyline Airways Invoice #INV-2026-984210 for Booking Ref SK-984210. Passenger: Sarah Jenkins. Flight NYC-LHR $1,100, Taxes $100, Unapproved Fuel Surcharge $175.',
      lineItems: [
        {
          id: 'item-1',
          description: 'Flight Fare NYC to LHR Roundtrip',
          category: 'Flight',
          quantity: 1,
          unitPrice: 1100.00,
          totalPrice: 1100.00,
          bookingRef: 'SK-984210',
          serviceDate: '2026-08-12'
        },
        {
          id: 'item-2',
          description: 'Standard Airport Taxes & Fees',
          category: 'Tax/Fee',
          quantity: 1,
          unitPrice: 100.00,
          totalPrice: 100.00,
          bookingRef: 'SK-984210',
          serviceDate: '2026-08-12'
        },
        {
          id: 'item-3',
          description: 'Peak Season Carrier Fuel Surcharge (Uncontracted)',
          category: 'Tax/Fee',
          quantity: 1,
          unitPrice: 175.00,
          totalPrice: 175.00,
          bookingRef: 'SK-984210',
          serviceDate: '2026-08-12'
        }
      ]
    }
  },
  {
    id: 'sample-hyatt-resort-fee',
    title: 'Grand Hyatt Regency (Unexpected Resort Fee)',
    vendor: 'Grand Hyatt Regency',
    scenario: '⚠️ DISCREPANCY: Invoiced $1,057.00 vs Booking Master $952.00 ($105 Resort Fee charged despite contract waiver)',
    filename: 'Invoice_HYATT7721_GrandHyatt.pdf',
    mockBase64: '',
    expectedExtraction: {
      id: 'inv-hyatt-7721',
      vendorName: 'Grand Hyatt Regency',
      invoiceNumber: 'GHR-88412',
      invoiceDate: '2026-08-18',
      currency: 'USD',
      subtotal: 945.00,
      taxAmount: 112.00,
      totalAmount: 1057.00,
      bookingRef: 'HYATT-7721',
      passengerOrGuestName: 'David Miller',
      rawTextNotes: 'Grand Hyatt Regency Folio #GHR-88412. Guest: David Miller. Ref: HYATT-7721. 3 Nights $850, Resort Fee $95 + Tax $10 = $105 extra.',
      lineItems: [
        {
          id: 'item-hyatt-1',
          description: 'Deluxe King Suite (3 Nights @ $283.33/night)',
          category: 'Hotel',
          quantity: 3,
          unitPrice: 283.33,
          totalPrice: 850.00,
          bookingRef: 'HYATT-7721',
          serviceDate: '2026-08-15'
        },
        {
          id: 'item-hyatt-2',
          description: 'Daily Urban Resort Fee ($35/night)',
          category: 'Tax/Fee',
          quantity: 3,
          unitPrice: 35.00,
          totalPrice: 105.00,
          bookingRef: 'HYATT-7721',
          serviceDate: '2026-08-15'
        },
        {
          id: 'item-hyatt-3',
          description: 'State & Municipal Occupancy Tax',
          category: 'Tax/Fee',
          quantity: 1,
          unitPrice: 102.00,
          totalPrice: 102.00,
          bookingRef: 'HYATT-7721',
          serviceDate: '2026-08-15'
        }
      ]
    }
  },
  {
    id: 'sample-eurotrans-match',
    title: 'EuroTrans Express Rail (Exact Match)',
    vendor: 'EuroTrans Express Rail',
    scenario: '✅ PERFECT MATCH: Invoiced $264.00 matches Booking Master expected $264.00 exactly.',
    filename: 'Invoice_EURO33019_EuroTrans.pdf',
    mockBase64: '',
    expectedExtraction: {
      id: 'inv-euro-33019',
      vendorName: 'EuroTrans Express Rail',
      invoiceNumber: 'ETR-99214',
      invoiceDate: '2026-08-18',
      currency: 'USD',
      subtotal: 240.00,
      taxAmount: 24.00,
      totalAmount: 264.00,
      bookingRef: 'EURO-33019',
      passengerOrGuestName: 'Elena Rostova',
      rawTextNotes: 'EuroTrans Express Rail Ticket ETR-99214. Passenger: Elena Rostova. Booking Ref: EURO-33019. Total $264.00.',
      lineItems: [
        {
          id: 'item-euro-1',
          description: 'First Class High Speed Ticket Paris to Zurich',
          category: 'Transfer',
          quantity: 1,
          unitPrice: 240.00,
          totalPrice: 240.00,
          bookingRef: 'EURO-33019',
          serviceDate: '2026-08-18'
        },
        {
          id: 'item-euro-2',
          description: 'EU Rail Transit Tax (10%)',
          category: 'Tax/Fee',
          quantity: 1,
          unitPrice: 24.00,
          totalPrice: 24.00,
          bookingRef: 'EURO-33019',
          serviceDate: '2026-08-18'
        }
      ]
    }
  }
];
