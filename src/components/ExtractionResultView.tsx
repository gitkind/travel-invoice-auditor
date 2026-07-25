import React from 'react';
import { ExtractedInvoice } from '../types';
import { Building2, Calendar, FileText, User, DollarSign, Tag, CheckCircle } from 'lucide-react';

interface ExtractionResultViewProps {
  invoice: ExtractedInvoice;
  onUpdateInvoiceField?: (field: keyof ExtractedInvoice, value: any) => void;
}

export const ExtractionResultView: React.FC<ExtractionResultViewProps> = ({
  invoice,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-1">
            <CheckCircle className="w-3.5 h-3.5" />
            Gemini Extracted Invoice Data
          </span>
          <h2 className="text-xl font-bold text-slate-900">
            {invoice.vendorName}
          </h2>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-slate-900">
            ${invoice.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 font-medium">Invoiced Total ({invoice.currency})</p>
        </div>
      </div>

      {/* Grid of Key Fields */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Vendor Name</span>
          </div>
          <p className="font-semibold text-slate-900 text-sm truncate">
            {invoice.vendorName}
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Tag className="w-3.5 h-3.5 text-slate-400" />
            <span>Booking Ref / PNR</span>
          </div>
          <p className="font-mono font-bold text-blue-600 text-sm">
            {invoice.bookingRef || 'N/A'}
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Passenger / Guest</span>
          </div>
          <p className="font-semibold text-slate-900 text-sm truncate">
            {invoice.passengerOrGuestName || 'N/A'}
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Invoice Date</span>
          </div>
          <p className="font-semibold text-slate-900 text-sm">
            {invoice.invoiceDate || 'N/A'}
          </p>
        </div>
      </div>

      {/* Itemized Line Items Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-600" />
          <span>Extracted Line Items ({invoice.lineItems.length})</span>
        </h3>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {invoice.lineItems.map((item, idx) => (
                <tr key={item.id || idx} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {item.description}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    ${item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    ${item.totalPrice.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50/80 border-t border-slate-200 font-semibold text-slate-900">
              <tr>
                <td colSpan={3} className="py-2 px-3 text-right text-slate-500">Subtotal:</td>
                <td colSpan={2} className="py-2 px-3 text-right font-mono">${invoice.subtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan={3} className="py-2 px-3 text-right text-slate-500">Taxes & Regulatory Fees:</td>
                <td colSpan={2} className="py-2 px-3 text-right font-mono">${invoice.taxAmount.toFixed(2)}</td>
              </tr>
              <tr className="text-sm font-bold bg-slate-100/60">
                <td colSpan={3} className="py-2.5 px-3 text-right text-slate-900">Grand Total Invoiced:</td>
                <td colSpan={2} className="py-2.5 px-3 text-right font-mono text-blue-600">${invoice.totalAmount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
