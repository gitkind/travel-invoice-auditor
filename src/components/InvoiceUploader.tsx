import React, { useState, useRef } from 'react';
import { Upload, FileText, Sparkles, CheckCircle2, AlertTriangle, FileUp, Zap, Image as ImageIcon } from 'lucide-react';
import { SAMPLE_INVOICE_PRESETS } from '../data/sampleInvoices';
import { SampleInvoicePreset, ExtractedInvoice } from '../types';

interface InvoiceUploaderProps {
  onProcessCustomInvoice: (file: File) => void;
  onSelectPreset: (preset: SampleInvoicePreset) => void;
  isExtracting: boolean;
  selectedPresetId: string | null;
  uploadedFilename: string | null;
}

export const InvoiceUploader: React.FC<InvoiceUploaderProps> = ({
  onProcessCustomInvoice,
  onSelectPreset,
  isExtracting,
  selectedPresetId,
  uploadedFilename,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onProcessCustomInvoice(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onProcessCustomInvoice(e.target.files[0]);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileUp className="w-5 h-5 text-blue-600" />
            <span>Upload Travel Vendor Invoice (PDF or Image)</span>
          </h2>
          <p className="text-sm text-slate-500">
            Upload your travel voucher, flight e-ticket, hotel folio, or rail receipt to automatically extract fields with Gemini AI.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Drag & Drop Upload Zone */}
        <div className="lg:col-span-2">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
                : uploadedFilename
                ? 'border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/50'
                : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/20'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              onChange={handleChange}
              className="hidden"
            />

            {isExtracting ? (
              <div className="flex flex-col items-center justify-center py-4">
                <div className="relative mb-3">
                  <div className="w-12 h-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
                  <Sparkles className="w-5 h-5 text-blue-600 absolute inset-0 m-auto" />
                </div>
                <p className="font-semibold text-slate-800 text-base">
                  Analyzing Document with Gemini 3.6 Flash...
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Extracting vendor, PNR, passenger name, taxes, and itemized lines
                </p>
              </div>
            ) : uploadedFilename ? (
              <div className="flex flex-col items-center justify-center py-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-bold text-slate-900 text-sm">
                  Loaded: {uploadedFilename}
                </p>
                <p className="text-xs text-emerald-700 mt-1 font-medium">
                  Click or drag another file to re-extract
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-2">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="font-semibold text-slate-800 text-sm">
                  Drag & Drop travel invoice PDF or image here
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports PDF, PNG, JPG files up to 20MB
                </p>
                <button
                  type="button"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <FileText className="w-4 h-4" />
                  Browse Local Files
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 1-Click Sample Invoices Preset Selector */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                1-Click Sample Invoices
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Test instant extraction & reconciliation scenarios without uploading local PDFs:
            </p>

            <div className="space-y-2">
              {SAMPLE_INVOICE_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => onSelectPreset(preset)}
                    disabled={isExtracting}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-500'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-100/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                      <span>{preset.vendor}</span>
                      <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                        {preset.id.includes('overcharge')
                          ? 'Overcharge'
                          : preset.id.includes('resort')
                          ? 'Resort Fee'
                          : 'Exact Match'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-tight">
                      {preset.scenario}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
