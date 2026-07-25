import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { InvoiceUploader } from './components/InvoiceUploader';
import { ExtractionResultView } from './components/ExtractionResultView';
import { ReconciliationView } from './components/ReconciliationView';
import { BookingMasterTable } from './components/BookingMasterTable';
import { PythonStreamlitView } from './components/PythonStreamlitView';
import { INITIAL_BOOKING_MASTER } from './data/sampleBookings';
import { SAMPLE_INVOICE_PRESETS } from './data/sampleInvoices';
import { reconcileInvoiceWithMaster } from './utils/reconciliationEngine';
import { BookingMasterRow, ExtractedInvoice, SampleInvoicePreset } from './types';
import { FileCheck, Sparkles, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'audit' | 'master' | 'python' | 'history'>('audit');
  const [bookingMaster, setBookingMaster] = useState<BookingMasterRow[]>(INITIAL_BOOKING_MASTER);
  const [selectedPreset, setSelectedPreset] = useState<SampleInvoicePreset | null>(SAMPLE_INVOICE_PRESETS[0]);
  const [customInvoice, setCustomInvoice] = useState<ExtractedInvoice | null>(null);
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(SAMPLE_INVOICE_PRESETS[0].filename);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [auditStatus, setAuditStatus] = useState<'APPROVED' | 'FLAGGED' | 'PENDING'>('PENDING');

  // Active Extracted Invoice (either selected preset or custom extracted)
  const activeInvoice: ExtractedInvoice = useMemo(() => {
    if (customInvoice) return customInvoice;
    if (selectedPreset) return selectedPreset.expectedExtraction;
    return SAMPLE_INVOICE_PRESETS[0].expectedExtraction;
  }, [customInvoice, selectedPreset]);

  // Compute Reconciliation Result
  const reconciliation = useMemo(() => {
    return reconcileInvoiceWithMaster(activeInvoice, bookingMaster);
  }, [activeInvoice, bookingMaster]);

  // Handle Preset Select
  const handleSelectPreset = (preset: SampleInvoicePreset) => {
    setCustomInvoice(null);
    setSelectedPreset(preset);
    setUploadedFilename(preset.filename);
    setAuditStatus('PENDING');
  };

  // Handle Custom Invoice PDF Upload
  const handleProcessCustomInvoice = async (file: File) => {
    setIsExtracting(true);
    setUploadedFilename(file.name);
    setSelectedPreset(null);
    setAuditStatus('PENDING');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Data = e.target?.result as string;

        const res = await fetch('/api/extract-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64Data,
            mimeType: file.type || 'application/pdf',
            filename: file.name,
          }),
        });

        const data = await res.json();
        if (data.success && data.invoice) {
          setCustomInvoice(data.invoice);
        } else {
          alert(`Extraction error: ${data.error || 'Failed to extract invoice data.'}`);
        }
        setIsExtracting(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error('Error processing invoice:', err);
      alert('Failed to connect to extraction server.');
      setIsExtracting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col">
      {/* Top Navbar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        discrepancyCount={reconciliation.discrepancies.length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {activeTab === 'audit' && (
          <div className="space-y-6">
            
            {/* Invoice Uploader */}
            <InvoiceUploader
              onProcessCustomInvoice={handleProcessCustomInvoice}
              onSelectPreset={handleSelectPreset}
              isExtracting={isExtracting}
              selectedPresetId={selectedPreset ? selectedPreset.id : null}
              uploadedFilename={uploadedFilename}
            />

            {/* Reconciliation Audit Results (Discrepancy Engine View) */}
            <ReconciliationView
              reconciliation={reconciliation}
              extractedInvoice={activeInvoice}
              auditStatus={auditStatus}
              onAuditAction={(action) => setAuditStatus(action)}
            />

            {/* Extracted Invoice Details & Line Items */}
            <ExtractionResultView invoice={activeInvoice} />
          </div>
        )}

        {activeTab === 'master' && (
          <BookingMasterTable
            bookings={bookingMaster}
            onUpdateBookings={(updated) => setBookingMaster(updated)}
            onResetToDefault={() => setBookingMaster(INITIAL_BOOKING_MASTER)}
          />
        )}

        {activeTab === 'python' && <PythonStreamlitView />}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 Travel Vendor Invoice Auditor — Powered by Google Gemini 3.6 Flash</p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('python')}
              className="text-emerald-600 font-semibold hover:underline"
            >
              View Python Streamlit Code
            </button>
            <button
              onClick={() => setActiveTab('master')}
              className="text-blue-600 font-semibold hover:underline"
            >
              Booking Master Database
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
