import React, { useState } from 'react';
import { BookingMasterRow } from '../types';
import { Search, Plus, Upload, RefreshCw, Trash2, Edit2, FileSpreadsheet, CheckCircle } from 'lucide-react';

interface BookingMasterTableProps {
  bookings: BookingMasterRow[];
  onUpdateBookings: (bookings: BookingMasterRow[]) => void;
  onResetToDefault: () => void;
}

export const BookingMasterTable: React.FC<BookingMasterTableProps> = ({
  bookings,
  onUpdateBookings,
  onResetToDefault,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newRow, setNewRow] = useState<Partial<BookingMasterRow>>({
    bookingRef: '',
    passengerName: '',
    vendorName: '',
    category: 'Flight',
    serviceDate: new Date().toISOString().split('T')[0],
    expectedBaseAmount: 0,
    expectedTaxAmount: 0,
    expectedTotalAmount: 0,
    status: 'Confirmed',
    notes: '',
  });

  const filteredBookings = bookings.filter((b) => {
    const query = searchTerm.toLowerCase();
    return (
      b.bookingRef.toLowerCase().includes(query) ||
      b.passengerName.toLowerCase().includes(query) ||
      b.vendorName.toLowerCase().includes(query) ||
      b.category.toLowerCase().includes(query)
    );
  });

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').map((l) => l.trim()).filter((l) => l);
        if (lines.length <= 1) return;

        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
        const parsedRows: BookingMasterRow[] = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (cols.length >= 5) {
            parsedRows.push({
              bookingRef: cols[0] || `REF-${i}`,
              passengerName: cols[1] || 'Guest',
              vendorName: cols[2] || 'Vendor',
              category: (cols[3] as any) || 'Flight',
              serviceDate: cols[4] || '2026-08-01',
              expectedBaseAmount: parseFloat(cols[5]) || 0,
              expectedTaxAmount: parseFloat(cols[6]) || 0,
              expectedTotalAmount: parseFloat(cols[7]) || parseFloat(cols[5]) || 0,
              status: 'Confirmed',
              notes: cols[8] || '',
            });
          }
        }

        if (parsedRows.length > 0) {
          onUpdateBookings(parsedRows);
        }
      } catch (err) {
        alert('Failed to parse CSV file. Ensure standard column layout.');
      }
    };
    reader.readAsText(file);
  };

  const handleSaveNewRow = () => {
    if (!newRow.bookingRef || !newRow.passengerName || !newRow.vendorName) {
      alert('Please fill in Booking Ref, Passenger Name, and Vendor Name.');
      return;
    }

    const base = Number(newRow.expectedBaseAmount) || 0;
    const tax = Number(newRow.expectedTaxAmount) || 0;
    const total = Number(newRow.expectedTotalAmount) || (base + tax);

    const created: BookingMasterRow = {
      bookingRef: newRow.bookingRef.trim().toUpperCase(),
      passengerName: newRow.passengerName.trim(),
      vendorName: newRow.vendorName.trim(),
      category: (newRow.category as any) || 'Flight',
      serviceDate: newRow.serviceDate || '2026-08-01',
      expectedBaseAmount: base,
      expectedTaxAmount: tax,
      expectedTotalAmount: total,
      status: 'Confirmed',
      notes: newRow.notes || '',
    };

    onUpdateBookings([created, ...bookings]);
    setIsAddingNew(false);
    setNewRow({
      bookingRef: '',
      passengerName: '',
      vendorName: '',
      category: 'Flight',
      serviceDate: new Date().toISOString().split('T')[0],
      expectedBaseAmount: 0,
      expectedTaxAmount: 0,
      expectedTotalAmount: 0,
      status: 'Confirmed',
      notes: '',
    });
  };

  const handleDeleteRow = (ref: string) => {
    onUpdateBookings(bookings.filter((b) => b.bookingRef !== ref));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            <span>Booking Master Database</span>
          </h2>
          <p className="text-xs text-slate-500">
            Approved corporate travel contracts, expected rates, and passenger references for discrepancy checking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-all shadow-sm">
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>Upload CSV</span>
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>

          <button
            onClick={() => setIsAddingNew(!isAddingNew)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <button
            onClick={onResetToDefault}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Filter by Booking Ref (PNR), Passenger, or Vendor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
      </div>

      {/* Add New Row Form */}
      {isAddingNew && (
        <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 mb-4">
          <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">
            Create Booking Master Record
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
            <input
              type="text"
              placeholder="Booking Ref (PNR)"
              value={newRow.bookingRef}
              onChange={(e) => setNewRow({ ...newRow, bookingRef: e.target.value })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <input
              type="text"
              placeholder="Passenger Name"
              value={newRow.passengerName}
              onChange={(e) => setNewRow({ ...newRow, passengerName: e.target.value })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <input
              type="text"
              placeholder="Vendor Name"
              value={newRow.vendorName}
              onChange={(e) => setNewRow({ ...newRow, vendorName: e.target.value })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <select
              value={newRow.category}
              onChange={(e) => setNewRow({ ...newRow, category: e.target.value as any })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            >
              <option value="Flight">Flight</option>
              <option value="Hotel">Hotel</option>
              <option value="Car Rental">Car Rental</option>
              <option value="Transfer">Transfer</option>
              <option value="Tour/Activity">Tour/Activity</option>
            </select>
            <input
              type="number"
              placeholder="Expected Base ($)"
              value={newRow.expectedBaseAmount || ''}
              onChange={(e) => setNewRow({ ...newRow, expectedBaseAmount: parseFloat(e.target.value) || 0 })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <input
              type="number"
              placeholder="Expected Tax ($)"
              value={newRow.expectedTaxAmount || ''}
              onChange={(e) => setNewRow({ ...newRow, expectedTaxAmount: parseFloat(e.target.value) || 0 })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <input
              type="number"
              placeholder="Expected Total ($)"
              value={newRow.expectedTotalAmount || ''}
              onChange={(e) => setNewRow({ ...newRow, expectedTotalAmount: parseFloat(e.target.value) || 0 })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
            <input
              type="date"
              value={newRow.serviceDate}
              onChange={(e) => setNewRow({ ...newRow, serviceDate: e.target.value })}
              className="p-2 border border-slate-300 rounded text-xs bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsAddingNew(false)}
              className="px-3 py-1.5 rounded text-xs border border-slate-300 bg-white hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveNewRow}
              className="px-3 py-1.5 rounded text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              Save Record
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
            <tr>
              <th className="py-2.5 px-3">Booking Ref</th>
              <th className="py-2.5 px-3">Passenger / Guest</th>
              <th className="py-2.5 px-3">Vendor</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Service Date</th>
              <th className="py-2.5 px-3 text-right">Base ($)</th>
              <th className="py-2.5 px-3 text-right">Tax ($)</th>
              <th className="py-2.5 px-3 text-right">Expected Total</th>
              <th className="py-2.5 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {filteredBookings.map((row) => (
              <tr key={row.bookingRef} className="hover:bg-slate-50">
                <td className="py-2.5 px-3 font-mono font-bold text-blue-600">
                  {row.bookingRef}
                </td>
                <td className="py-2.5 px-3 font-semibold text-slate-900">
                  {row.passengerName}
                </td>
                <td className="py-2.5 px-3 text-slate-700">
                  {row.vendorName}
                </td>
                <td className="py-2.5 px-3">
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                    {row.category}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-600">
                  {row.serviceDate}
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  ${row.expectedBaseAmount.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                  ${row.expectedTaxAmount.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 bg-slate-50/50">
                  ${row.expectedTotalAmount.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-center">
                  <button
                    onClick={() => handleDeleteRow(row.bookingRef)}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
