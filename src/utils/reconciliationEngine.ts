import { ExtractedInvoice, BookingMasterRow, ReconciliationResult, Discrepancy } from '../types';

export function reconcileInvoiceWithMaster(
  invoice: ExtractedInvoice,
  bookingMasterList: BookingMasterRow[]
): ReconciliationResult {
  const cleanRef = (invoice.bookingRef || '').trim().toUpperCase();
  const cleanPassenger = (invoice.passengerOrGuestName || '').trim().toLowerCase();
  const cleanVendor = (invoice.vendorName || '').trim().toLowerCase();

  // 1. Try finding exact booking ref match
  let matchedBooking: BookingMasterRow | null = null;

  if (cleanRef) {
    matchedBooking = bookingMasterList.find(
      (b) => b.bookingRef.trim().toUpperCase() === cleanRef
    ) || null;
  }

  // 2. Fallback search by passenger name + vendor matching
  if (!matchedBooking && cleanPassenger) {
    matchedBooking = bookingMasterList.find((b) => {
      const masterName = b.passengerName.trim().toLowerCase();
      const masterVendor = b.vendorName.trim().toLowerCase();
      const nameMatch = masterName.includes(cleanPassenger) || cleanPassenger.includes(masterName);
      const vendorMatch = masterVendor.includes(cleanVendor) || cleanVendor.includes(masterVendor);
      return nameMatch && vendorMatch;
    }) || null;
  }

  // If no booking found in master
  if (!matchedBooking) {
    return {
      matchedBooking: null,
      status: 'UNMATCHED',
      totalVariance: invoice.totalAmount,
      discrepancies: [
        {
          id: 'disc-unmatched',
          type: 'UNMATCHED_REF',
          severity: 'critical',
          field: 'Booking Reference / PNR',
          extractedValue: invoice.bookingRef || 'Not Provided',
          expectedValue: 'Active Booking Reference in Master',
          varianceAmount: invoice.totalAmount,
          description: `No matching record found in Booking Master for PNR '${invoice.bookingRef || 'N/A'}' or Passenger '${invoice.passengerOrGuestName || 'N/A'}'. Requires manual finance audit.`
        }
      ],
      lineItemComparisons: invoice.lineItems.map((item) => ({
        extractedItem: item,
        status: 'UNEXPECTED',
        expectedAmount: 0,
        variance: item.totalPrice
      }))
    };
  }

  const discrepancies: Discrepancy[] = [];

  // A. Total Amount Check
  const invTotal = Number(invoice.totalAmount) || 0;
  const expTotal = Number(matchedBooking.expectedTotalAmount) || 0;
  const totalVariance = Math.round((invTotal - expTotal) * 100) / 100;

  if (Math.abs(totalVariance) > 0.01) {
    discrepancies.push({
      id: `disc-total-${Date.now()}`,
      type: 'TOTAL_MISMATCH',
      severity: totalVariance > 0 ? 'critical' : 'warning',
      field: 'Total Invoice Amount',
      extractedValue: `$${invTotal.toFixed(2)}`,
      expectedValue: `$${expTotal.toFixed(2)}`,
      varianceAmount: totalVariance,
      description: totalVariance > 0
        ? `Invoice total of $${invTotal.toFixed(2)} exceeds expected booking master rate of $${expTotal.toFixed(2)} by $${totalVariance.toFixed(2)} (Overcharge).`
        : `Invoice total of $${invTotal.toFixed(2)} is lower than expected booking master rate of $${expTotal.toFixed(2)} by $${Math.abs(totalVariance).toFixed(2)}.`
    });
  }

  // B. Tax Check
  const invTax = Number(invoice.taxAmount) || 0;
  const expTax = Number(matchedBooking.expectedTaxAmount) || 0;
  const taxVariance = Math.round((invTax - expTax) * 100) / 100;

  if (Math.abs(taxVariance) > 0.05) {
    discrepancies.push({
      id: `disc-tax-${Date.now()}`,
      type: 'TAX_MISMATCH',
      severity: 'warning',
      field: 'Tax & Regulatory Fees',
      extractedValue: `$${invTax.toFixed(2)}`,
      expectedValue: `$${expTax.toFixed(2)}`,
      varianceAmount: taxVariance,
      description: `Extracted tax amount ($${invTax.toFixed(2)}) differs from contracted tax ($${expTax.toFixed(2)}) by $${taxVariance.toFixed(2)}.`
    });
  }

  // C. Vendor Name Check
  if (cleanVendor && !matchedBooking.vendorName.toLowerCase().includes(cleanVendor) && !cleanVendor.includes(matchedBooking.vendorName.toLowerCase())) {
    discrepancies.push({
      id: `disc-vendor-${Date.now()}`,
      type: 'VENDOR_MISMATCH',
      severity: 'info',
      field: 'Vendor Name',
      extractedValue: invoice.vendorName,
      expectedValue: matchedBooking.vendorName,
      description: `Vendor name on invoice ('${invoice.vendorName}') slightly differs from registered master vendor ('${matchedBooking.vendorName}').`
    });
  }

  // D. Line Items Audit
  const lineItemComparisons = invoice.lineItems.map((item) => {
    const desc = item.description.toLowerCase();
    const isSurchargeOrFee = desc.includes('surcharge') || desc.includes('resort fee') || desc.includes('luggage') || desc.includes('penalty') || desc.includes('unapproved');

    if (isSurchargeOrFee) {
      discrepancies.push({
        id: `disc-item-${item.id}`,
        type: 'LINE_ITEM_UNRECOGNIZED',
        severity: 'warning',
        field: `Line Item: ${item.description}`,
        extractedValue: `$${item.totalPrice.toFixed(2)}`,
        expectedValue: '$0.00 (Uncontracted)',
        varianceAmount: item.totalPrice,
        description: `Unapproved ancillary charge or fee detected: '${item.description}' for $${item.totalPrice.toFixed(2)}.`
      });

      return {
        extractedItem: item,
        status: 'UNEXPECTED' as const,
        expectedAmount: 0,
        variance: item.totalPrice
      };
    }

    return {
      extractedItem: item,
      status: 'MATCH' as const,
      expectedAmount: item.totalPrice,
      variance: 0
    };
  });

  const status = discrepancies.length === 0 ? 'PERFECT_MATCH' : 'DISCREPANCY_FOUND';

  return {
    matchedBooking,
    status,
    totalVariance,
    discrepancies,
    lineItemComparisons
  };
}
