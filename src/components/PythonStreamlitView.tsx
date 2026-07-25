import React, { useState } from 'react';
import { PYTHON_STREAMLIT_APP_CODE, PYTHON_REQUIREMENTS_TXT, PYTHON_README_MD } from '../data/pythonStreamlitCode';
import { Code2, Copy, Check, Download, FileText, Terminal, Sparkles, BookOpen } from 'lucide-react';
import JSZip from 'jszip';

export const PythonStreamlitView: React.FC = () => {
  const [activeFile, setActiveFile] = useState<'app.py' | 'requirements.txt' | 'README.md' | 'booking_master.csv'>('app.py');
  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const sampleCsvContent = `bookingRef,passengerName,vendorName,category,serviceDate,expectedBaseAmount,expectedTaxAmount,expectedTotalAmount
SK-984210,Sarah Jenkins,Skyline Airways,Flight,2026-08-12,1100.00,100.00,1200.00
HYATT-7721,David Miller,Grand Hyatt Regency,Hotel,2026-08-15,850.00,102.00,952.00
EURO-33019,Elena Rostova,EuroTrans Express Rail,Transfer,2026-08-18,240.00,24.00,264.00
HERTZ-55102,Michael Chen,Hertz Global Mobility,Car Rental,2026-08-20,420.00,50.40,470.40
`;

  const getActiveCode = () => {
    switch (activeFile) {
      case 'app.py':
        return PYTHON_STREAMLIT_APP_CODE;
      case 'requirements.txt':
        return PYTHON_REQUIREMENTS_TXT;
      case 'README.md':
        return PYTHON_README_MD;
      case 'booking_master.csv':
        return sampleCsvContent;
      default:
        return '';
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      zip.file('app.py', PYTHON_STREAMLIT_APP_CODE);
      zip.file('requirements.txt', PYTHON_REQUIREMENTS_TXT);
      zip.file('README.md', PYTHON_README_MD);
      zip.file('booking_master.csv', sampleCsvContent);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'streamlit_travel_invoice_auditor.zip';
      a.click();
    } catch (err) {
      console.error('Error generating zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              <Code2 className="w-3.5 h-3.5 text-emerald-600" />
              Complete Python Streamlit Project Source
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Python Streamlit Application Code
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete, runnable Streamlit Python code with Google Gemini AI PDF extraction & discrepancy highlighting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition-all"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Copied Code!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Copy {activeFile}</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all"
          >
            <Download className="w-4 h-4" />
            <span>{isZipping ? 'Zipping...' : 'Download Project (.zip)'}</span>
          </button>
        </div>
      </div>

      {/* Code File Tabs */}
      <div className="flex items-center space-x-1 border-b border-slate-200 bg-slate-900 px-4 pt-3 rounded-t-xl overflow-x-auto">
        {(['app.py', 'requirements.txt', 'README.md', 'booking_master.csv'] as const).map((file) => (
          <button
            key={file}
            onClick={() => setActiveFile(file)}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-t-lg transition-colors border-t border-x ${
              activeFile === file
                ? 'bg-slate-800 text-emerald-400 border-slate-700'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/50'
            }`}
          >
            {file}
          </button>
        ))}
      </div>

      {/* Code Display Area */}
      <div className="relative bg-slate-950 rounded-b-xl border-x border-b border-slate-800 p-4 font-mono text-xs overflow-x-auto max-h-[600px] text-slate-200">
        <pre className="leading-relaxed">
          <code>{getActiveCode()}</code>
        </pre>
      </div>

      {/* Technical Highlights / Architecture */}
      <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-2">
          <BookOpen className="w-4 h-4 text-blue-600" />
          <span>Python Streamlit Implementation Architecture</span>
        </h3>
        <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
          <li>
            <strong>Gemini PDF Extractor:</strong> Uses the official <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">google-genai</code> SDK with <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">types.Part.from_bytes()</code> to parse PDF invoices natively without third-party OCR wrappers.
          </li>
          <li>
            <strong>Structured Output Schema:</strong> Enforces JSON response schema for <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">vendorName</code>, <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">bookingRef</code>, <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">totalAmount</code>, <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">taxAmount</code>, and <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">lineItems</code>.
          </li>
          <li>
            <strong>Pandas Discrepancy Auditing:</strong> Matches invoice Booking Ref (PNR) or Passenger Name against Booking Master CSV DataFrame and calculates exact price variances.
          </li>
          <li>
            <strong>Discrepancy UI Highlighting:</strong> Injects custom Streamlit HTML/CSS metric cards to highlight total overcharges, tax miscalculations, and unapproved line item surcharges in high-contrast red/warning callouts.
          </li>
        </ul>
      </div>

    </div>
  );
};
