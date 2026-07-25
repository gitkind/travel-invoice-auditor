import { BookingMasterRow } from '../types';

export const INITIAL_BOOKING_MASTER: BookingMasterRow[] = [
  {
    bookingRef: 'SK-984210',
    passengerName: 'Sarah Jenkins',
    vendorName: 'Skyline Airways',
    category: 'Flight',
    serviceDate: '2026-08-12',
    expectedBaseAmount: 1100.00,
    expectedTaxAmount: 100.00,
    expectedTotalAmount: 1200.00,
    status: 'Confirmed',
    notes: 'Roundtrip NYC to London. Corporate rate applied.'
  },
  {
    bookingRef: 'HYATT-7721',
    passengerName: 'David Miller',
    vendorName: 'Grand Hyatt Regency',
    category: 'Hotel',
    serviceDate: '2026-08-15',
    expectedBaseAmount: 850.00,
    expectedTaxAmount: 102.00,
    expectedTotalAmount: 952.00,
    status: 'Confirmed',
    notes: '3 Nights Deluxe King Suite. Resort fee waived in contract.'
  },
  {
    bookingRef: 'EURO-33019',
    passengerName: 'Elena Rostova',
    vendorName: 'EuroTrans Express Rail',
    category: 'Transfer',
    serviceDate: '2026-08-18',
    expectedBaseAmount: 240.00,
    expectedTaxAmount: 24.00,
    expectedTotalAmount: 264.00,
    status: 'Confirmed',
    notes: 'First Class High Speed Rail Pass Paris -> Zurich.'
  },
  {
    bookingRef: 'HERTZ-55102',
    passengerName: 'Michael Chen',
    vendorName: 'Hertz Global Mobility',
    category: 'Car Rental',
    serviceDate: '2026-08-20',
    expectedBaseAmount: 420.00,
    expectedTaxAmount: 50.40,
    expectedTotalAmount: 470.40,
    status: 'Confirmed',
    notes: 'Full-size SUV rental 4 days. Full insurance included.'
  },
  {
    bookingRef: 'TOUR-9014',
    passengerName: 'Sarah Jenkins',
    vendorName: 'Alpine Excursions Ltd',
    category: 'Tour/Activity',
    serviceDate: '2026-08-22',
    expectedBaseAmount: 350.00,
    expectedTaxAmount: 35.00,
    expectedTotalAmount: 385.00,
    status: 'Confirmed',
    notes: 'Private Guided Glacier Tour.'
  }
];
