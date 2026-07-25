import React from 'react';
import { Plane, FileCheck, Database, Code2, ShieldAlert, Sparkles, Download } from 'lucide-react';

interface HeaderProps {
  activeTab: 'audit' | 'master' | 'python' | 'history';
  setActiveTab: (tab: 'audit' | 'master' | 'python' | 'history') => void;
  discrepancyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  discrepancyCount,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl shadow-md">
              <Plane className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-lg text-slate-100 tracking-tight">
                  Travel Invoice Auditor
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                  Gemini 3.6 Flash
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                AI PDF Vendor Extraction & Booking Master Discrepancy Reconciliation
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              id="tab-audit"
              onClick={() => setActiveTab('audit')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'audit'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>Extraction & Audit</span>
              {discrepancyCount > 0 && (
                <span className="bg-rose-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                  {discrepancyCount}
                </span>
              )}
            </button>

            <button
              id="tab-master"
              onClick={() => setActiveTab('master')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'master'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Database className="w-4 h-4" />
              <span className="hidden md:inline">Booking Master</span>
              <span className="md:hidden">Master</span>
            </button>

            <button
              id="tab-python"
              onClick={() => setActiveTab('python')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'python'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Code2 className="w-4 h-4 text-emerald-300" />
              <span>Python Streamlit Code</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};
