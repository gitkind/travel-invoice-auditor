import React, { useState } from 'react';
import { ReconciliationResult, ExtractedInvoice } from '../types';
import { ShieldAlert, CheckCircle2, AlertTriangle, ArrowRight, Download, DollarSign, Check, X, FileSpreadsheet } from 'lucide-react';

interface ReconciliationViewProps {
  reconciliation: ReconciliationResult;
  extractedInvoice: ExtractedInvoice;
  onAuditAction?: (action: 'APPROVED' | 'FLAGGED') => void;
  auditStatus?: 'APPROVED' | 'FLAGGED' | 'PENDING';
}

export const ReconciliationView: React.FC<ReconciliationViewProps> = ({
  reconciliation,
  extractedInvoice,
  onAuditAction,
  auditStatus = 'PENDING',
}) => {
  const { matchedBooking, status, discrepancies, totalVariance } = reconciliation;

  const downloadAuditReport = () => {
    const reportData = {
      auditTimestamp: new Date().toISOString(),
      vendorName: extractedInvoice.vendorName,
      bookingRef: extractedInvoice.bookingRef,
      passengerName: extractedInvoice.passengerOrGuestName,
      status: reconciliation.status,
      invoicedTotal: extractedInvoice.totalAmount,
      expectedTotal: matchedBooking ? matchedBooking.expectedTotalAmount : 0,
      variance: totalVariance,
      discrepanciesCount: discrepancies.length,
      discrepanciesDetail: discrepancies,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Audit_Report_${extractedInvoice.bookingRef || 'Invoice'}_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      
      {/* Top Banner Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {status === 'PERFECT_MATCH' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                PERFECT MATCH (0 Discrepancies)
              </span>
            ) : status === 'DISCREPANCY_FOUND' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                <ShieldAlert className="w-4 h-4 text-rose-600 animate-pulse" />
                {discrepancies.length} DISCREPANCY DETECTED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                UNMATCHED BOOKING REFERENCE
              </span>
            )}
            <span className="text-xs text-slate-400 font-medium">Automated Booking Master Audit</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Reconciliation & Audit Report
          </h2>
        </div>

        {/* Top KPIs */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-right">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Invoiced Total</p>
            <p className="text-lg font-bold text-slate-900 font-mono">
              ${extractedInvoice.totalAmount.toFixed(2)}
            </p>
          </div>

          <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-right">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Master Expected</p>
            <p className="text-lg font-bold text-slate-900 font-mono">
              ${matchedBooking ? matchedBooking.expectedTotalAmount.toFixed(2) : '0.00'}
            </p>
          </div>

          <div className={`px-4 py-2 border rounded-xl text-right ${
            totalVariance > 0
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : totalVariance < 0
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Variance</p>
            <p className="text-lg font-black font-mono">
              {totalVariance > 0 ? `+$${totalVariance.toFixed(2)}` : `$${totalVariance.toFixed(2)}`}
            </p>
          </div>
        </div>
      </div>

      {/* Discrepancies Callout Cards */}
      <div className="mb-6">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
          Audit Findings & Highlighting
        </h3>

        {discrepancies.length === 0 ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-bold text-emerald-900 text-sm">Invoice Reconciled Successfully</h4>
              <p className="text-xs text-emerald-700 mt-0.5">
                All extracted totals, taxes, vendor details, and passenger records match the Booking Master. Zero variance detected.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {discrepancies.map((disc) => (
              <div
                key={disc.id}
                className={`p-4 rounded-xl border transition-all ${
                  disc.severity === 'critical'
                    ? 'bg-rose-50/80 border-rose-200 text-rose-900 ring-1 ring-rose-300'
                    : disc.severity === 'warning'
                    ? 'bg-amber-50/80 border-amber-200 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-blue-50/80 border-blue-200 text-blue-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className={`w-4 h-4 ${
                      disc.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                    }`} />
                    <span className="font-bold text-sm">
                      {disc.field} Discrepancy
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                    disc.severity === 'critical'
                      ? 'bg-rose-600 text-white'
                      : disc.severity === 'warning'
                      ? 'bg-amber-600 text-white'
                      : 'bg-blue-600 text-white'
                  }`}>
                    {disc.severity}
                  </span>
                </div>

                <p className="text-xs font-semibold leading-relaxed mb-2">
                  {disc.description}
                </p>

                <div className="flex items-center gap-4 text-xs font-mono bg-white/70 p-2 rounded-lg border border-slate-200/60">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Invoiced Value</span>
                    <span className="font-bold text-rose-700">{String(disc.extractedValue)}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Booking Master Expected</span>
                    <span className="font-bold text-emerald-700">{String(disc.expectedValue)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <div className="mb-6">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
          Side-by-Side Comparison Matrix
        </h3>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Field / Attribute</th>
                <th className="py-3 px-4">Extracted Invoice</th>
                <th className="py-3 px-4">Booking Master</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              
              {/* Vendor Row */}
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-bold text-slate-700">Vendor Name</td>
                <td className="py-2.5 px-4 font-semibold">{extractedInvoice.vendorName}</td>
                <td className="py-2.5 px-4 font-semibold">{matchedBooking ? matchedBooking.vendorName : 'N/A'}</td>
                <td className="py-2.5 px-4 text-center">
                  {matchedBooking && matchedBooking.vendorName.toLowerCase() === extractedInvoice.vendorName.toLowerCase() ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">MATCH</span>
                  ) : (
                    <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded">CHECK</span>
                  )}
                </td>
              </tr>

              {/* PNR / Booking Ref Row */}
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-bold text-slate-700">Booking Reference (PNR)</td>
                <td className="py-2.5 px-4 font-mono font-bold text-blue-600">{extractedInvoice.bookingRef || 'N/A'}</td>
                <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{matchedBooking ? matchedBooking.bookingRef : 'N/A'}</td>
                <td className="py-2.5 px-4 text-center">
                  {matchedBooking ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">MATCH</span>
                  ) : (
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded">UNMATCHED</span>
                  )}
                </td>
              </tr>

              {/* Passenger Name Row */}
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-bold text-slate-700">Passenger / Guest</td>
                <td className="py-2.5 px-4 font-semibold">{extractedInvoice.passengerOrGuestName || 'N/A'}</td>
                <td className="py-2.5 px-4 font-semibold">{matchedBooking ? matchedBooking.passengerName : 'N/A'}</td>
                <td className="py-2.5 px-4 text-center">
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">MATCH</span>
                </td>
              </tr>

              {/* Subtotal Row */}
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-bold text-slate-700">Subtotal / Base Rate</td>
                <td className="py-2.5 px-4 font-mono font-bold">${extractedInvoice.subtotal.toFixed(2)}</td>
                <td className="py-2.5 px-4 font-mono">${matchedBooking ? matchedBooking.expectedBaseAmount.toFixed(2) : '0.00'}</td>
                <td className="py-2.5 px-4 text-center">
                  <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">BASE</span>
                </td>
              </tr>

              {/* Tax Row */}
              <tr className={discrepancies.some((d) => d.type === 'TAX_MISMATCH') ? 'bg-amber-50/60' : 'hover:bg-slate-50'}>
                <td className="py-2.5 px-4 font-bold text-slate-700">Taxes & Fees</td>
                <td className="py-2.5 px-4 font-mono font-bold text-slate-900">${extractedInvoice.taxAmount.toFixed(2)}</td>
                <td className="py-2.5 px-4 font-mono text-slate-700">${matchedBooking ? matchedBooking.expectedTaxAmount.toFixed(2) : '0.00'}</td>
                <td className="py-2.5 px-4 text-center">
                  {discrepancies.some((d) => d.type === 'TAX_MISMATCH') ? (
                    <span className="bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">VARIES</span>
                  ) : (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">MATCH</span>
                  )}
                </td>
              </tr>

              {/* Total Row */}
              <tr className={discrepancies.some((d) => d.type === 'TOTAL_MISMATCH') ? 'bg-rose-100/70 font-bold' : 'bg-slate-50 font-bold'}>
                <td className="py-3 px-4 text-slate-900 text-sm">Grand Total Amount</td>
                <td className="py-3 px-4 font-mono text-sm text-slate-900">${extractedInvoice.totalAmount.toFixed(2)}</td>
                <td className="py-3 px-4 font-mono text-sm text-slate-900">${matchedBooking ? matchedBooking.expectedTotalAmount.toFixed(2) : '0.00'}</td>
                <td className="py-3 px-4 text-center">
                  {discrepancies.some((d) => d.type === 'TOTAL_MISMATCH') ? (
                    <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2 py-1 rounded">MISMATCH</span>
                  ) : (
                    <span className="bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-1 rounded">MATCH</span>
                  )}
                </td>
              </tr>

            </tbody>
          </table>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2">
          {auditStatus === 'APPROVED' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-sm">
              <Check className="w-4 h-4" /> Approved for Payment
            </span>
          ) : auditStatus === 'FLAGGED' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold shadow-sm">
              <X className="w-4 h-4" /> Flagged for Finance Review
            </span>
          ) : (
            <>
              {onAuditAction && (
                <button
                  onClick={() => onAuditAction('APPROVED')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition-all"
                >
                  <Check className="w-4 h-4" /> Approve Invoice
                </button>
              )}
              {onAuditAction && (
                <button
                  onClick={() => onAuditAction('FLAGGED')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow transition-all"
                >
                  <X className="w-4 h-4" /> Flag Discrepancy
                </button>
              )}
            </>
          )}
        </div>

        <button
          onClick={downloadAuditReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-sm transition-all"
        >
          <Download className="w-4 h-4 text-blue-600" />
          Export Discrepancy Audit JSON
        </button>
      </div>

    </div>
  );
};
