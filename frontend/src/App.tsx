import { useState, useRef, ChangeEvent } from 'react';
import { ParsedReceipt, LineItem } from './types';

const API_URL = 'http://localhost:3001/api';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ParsedReceipt | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setData(null);
      setSaved(false);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('receipt', file);

    try {
      const response = await fetch(`${API_URL}/parse`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to parse receipt');
      }

      const parsedData: ParsedReceipt = await response.json();
      // Add sensible defaults if null
      setData({
        merchant: parsedData.merchant || '',
        date: parsedData.date || new Date().toISOString().split('T')[0],
        total: parsedData.total || 0,
        line_items: parsedData.line_items || [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!data) return;

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/receipts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to save receipt');
      }

      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof ParsedReceipt, value: any) => {
    if (!data) return;
    setData({ ...data, [field]: value });
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    if (!data) return;
    const newItems = [...data.line_items];
    newItems[index] = { ...newItems[index], [field]: value };
    setData({ ...data, line_items: newItems });
  };

  const addLineItem = () => {
    if (!data) return;
    setData({
      ...data,
      line_items: [...data.line_items, { name: '', amount: 0 }],
    });
  };

  const removeLineItem = (index: number) => {
    if (!data) return;
    const newItems = data.line_items.filter((_, i) => i !== index);
    setData({ ...data, line_items: newItems });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8 font-sans selection:bg-indigo-500/30">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-500/10 rounded-2xl mb-2 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
            ReceiptLens
          </h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Upload any receipt. Our AI extracts the structured data instantly so you can review, edit, and save.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Upload & Preview */}
          <div className="space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <h2 className="text-xl font-semibold mb-6 flex items-center text-slate-200">
                <span className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 mr-3 text-sm border border-indigo-500/30">1</span>
                Upload Image
              </h2>
              
              <div 
                className="border-2 border-dashed border-slate-600 rounded-2xl p-8 text-center hover:border-indigo-400/50 transition-colors cursor-pointer bg-slate-900/50"
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept="image/jpeg, image/png" 
                  onChange={handleFileChange}
                />
                
                {!previewUrl ? (
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 text-slate-400 border border-slate-700">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    </div>
                    <p className="text-slate-300 font-medium mb-1">Click to browse or drag and drop</p>
                    <p className="text-slate-500 text-sm">Supports JPG, PNG</p>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden shadow-lg border border-slate-700/50">
                    <img src={previewUrl} alt="Receipt preview" className="w-full max-h-[400px] object-contain bg-slate-900/80" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <span className="bg-slate-800/90 text-slate-200 px-4 py-2 rounded-lg backdrop-blur-md border border-slate-600 text-sm font-medium">Change Image</span>
                    </div>
                  </div>
                )}
              </div>

              {file && (
                <button
                  onClick={handleUpload}
                  disabled={loading}
                  className="w-full mt-6 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white font-semibold py-3 px-6 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Extracting Data...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      Parse Receipt
                    </>
                  )}
                </button>
              )}

              {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-start gap-3">
                  <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <p>{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Results & Editing */}
          <div className="space-y-6">
            <div className={`bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 shadow-2xl transition-all duration-500 ${data ? 'opacity-100 translate-y-0' : 'opacity-50 translate-y-4 pointer-events-none'}`}>
              <h2 className="text-xl font-semibold mb-6 flex items-center text-slate-200">
                <span className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 mr-3 text-sm border border-cyan-500/30">2</span>
                Review & Edit
              </h2>

              {data ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Merchant</label>
                      <input 
                        type="text" 
                        value={data.merchant || ''} 
                        onChange={(e) => updateField('merchant', e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Unknown Merchant"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Date</label>
                      <input 
                        type="date" 
                        value={data.date || ''} 
                        onChange={(e) => updateField('date', e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all color-scheme-dark"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Line Items</label>
                      <button onClick={addLineItem} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                        Add Item
                      </button>
                    </div>
                    
                    <div className="space-y-2 max-h-[240px] overflow-y-auto pr-2 custom-scrollbar">
                      {data.line_items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 bg-slate-900/30 p-2 rounded-xl border border-slate-700/50 group">
                          <input 
                            type="text" 
                            value={item.name}
                            onChange={(e) => updateLineItem(idx, 'name', e.target.value)}
                            className="flex-1 bg-transparent border-none text-sm px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 rounded-md"
                            placeholder="Item name"
                          />
                          <div className="relative w-28 shrink-0">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                            <input 
                              type="number" 
                              value={item.amount || ''}
                              onChange={(e) => updateLineItem(idx, 'amount', parseFloat(e.target.value) || 0)}
                              className="w-full bg-slate-800/50 border border-slate-700/50 rounded-lg pl-7 pr-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 text-right"
                              placeholder="0.00"
                              step="0.01"
                            />
                          </div>
                          <button 
                            onClick={() => removeLineItem(idx)}
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </div>
                      ))}
                      {data.line_items.length === 0 && (
                        <div className="text-center py-6 text-slate-500 text-sm italic border border-dashed border-slate-700/50 rounded-xl">
                          No line items found
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-700/50 flex items-center justify-between">
                    <span className="text-lg font-medium text-slate-300">Total Amount</span>
                    <div className="relative w-40">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
                      <input 
                        type="number" 
                        value={data.total || ''} 
                        onChange={(e) => updateField('total', parseFloat(e.target.value) || 0)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-xl pl-8 pr-4 py-3 text-xl font-bold text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-right"
                        step="0.01"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleSave}
                    disabled={saving || saved}
                    className={`w-full mt-4 py-3 px-6 rounded-xl font-semibold transition-all transform active:scale-[0.98] flex justify-center items-center gap-2 ${
                      saved 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-white text-slate-900 hover:bg-slate-100 shadow-[0_0_20px_rgba(255,255,255,0.15)] disabled:opacity-50'
                    }`}
                  >
                    {saving ? (
                      'Saving...'
                    ) : saved ? (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        Saved Successfully
                      </>
                    ) : (
                      'Save Receipt'
                    )}
                  </button>
                </div>
              ) : (
                <div className="h-[400px] flex flex-col items-center justify-center text-slate-500 space-y-4">
                  <svg className="w-16 h-16 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <p>Upload a receipt to see the extracted data here</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      

    </div>
  );
}

export default App;
