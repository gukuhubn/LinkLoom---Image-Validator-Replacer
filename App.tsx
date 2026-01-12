import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Play, Download, AlertCircle, Plus, Trash2, Code, RefreshCw } from 'lucide-react';
import { ImageInput, ImageResult, AppConfig, ProcessingStats } from './types';
import { validateImageUrl, searchReplacementImage } from './services/api';
import StatsCards from './components/StatsCards';
import ResultsTable from './components/ResultsTable';

// Default configuration
const DEFAULT_CONFIG: AppConfig = {
  googleApiKey: '',
  searchEngineId: '',
  concurrency: 3,
  timeout: 10000,
  retryAttempts: 2,
  validateReplacements: true,
};

// Initial demo data
const DEMO_DATA: ImageInput[] = [
  { id: 'img-001', url: 'https://images.unsplash.com/photo-1542051841857-5f90071e7989', context: 'Tokyo skyline minimalist' },
  { id: 'img-002', url: 'https://broken-link-example.com/non-existent.jpg', context: 'Mountain landscape sunset high quality' },
  { id: 'img-003', url: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000', context: 'Urban city street' },
  { id: 'img-004', url: 'https://another-broken-site.org/pic.png', context: 'Fresh coffee beans roasted' },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'input' | 'config' | 'results'>('input');
  const [inputs, setInputs] = useState<ImageInput[]>(DEMO_DATA);
  const [jsonInput, setJsonInput] = useState<string>(JSON.stringify(DEMO_DATA, null, 2));
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [results, setResults] = useState<ImageResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  
  // Stats calculation
  const stats: ProcessingStats = {
    total: results.length,
    processed: results.filter(r => r.status !== 'pending').length,
    valid: results.filter(r => r.status === 'valid').length,
    replaced: results.filter(r => r.status === 'replaced').length,
    failed: results.filter(r => r.status === 'failed').length,
    pending: results.filter(r => r.status === 'pending').length,
  };

  // Sync JSON input with Form
  useEffect(() => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (Array.isArray(parsed)) {
        setInputs(parsed);
      }
    } catch (e) {
      // Invalid JSON, ignore
    }
  }, [jsonInput]);

  const handleConfigChange = (key: keyof AppConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setJsonInput(e.target.value);
  };

  const processImage = async (input: ImageInput): Promise<ImageResult> => {
    const result: ImageResult = {
      id: input.id,
      originalUrl: input.url,
      status: 'pending',
      timestamp: new Date().toISOString(),
    };

    try {
      // 1. Validate Original
      const validation = await validateImageUrl(input.url, config.timeout);
      
      if (validation.isValid) {
        return {
          ...result,
          status: 'valid',
          statusCode: validation.statusCode,
        };
      }

      // 2. If invalid, Search Replacement
      if (!config.googleApiKey || !config.searchEngineId) {
        return {
          ...result,
          status: 'failed',
          statusCode: validation.statusCode,
          error: 'Broken link & Missing API Config',
        };
      }

      try {
        const replacement = await searchReplacementImage(
          input.context,
          config.googleApiKey,
          config.searchEngineId
        );

        return {
          ...result,
          status: 'replaced',
          newUrl: replacement.url,
          searchQuery: replacement.query,
          error: validation.error, // Keep original error for context
        };

      } catch (searchError) {
        return {
          ...result,
          status: 'failed',
          statusCode: validation.statusCode,
          error: searchError instanceof Error ? searchError.message : 'Search failed',
        };
      }

    } catch (err) {
      return {
        ...result,
        status: 'failed',
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }
  };

  const startProcessing = async () => {
    if (inputs.length === 0) return;
    
    setIsProcessing(true);
    setActiveTab('results');
    setResults(inputs.map(i => ({
      id: i.id,
      originalUrl: i.url,
      status: 'pending',
      timestamp: new Date().toISOString()
    })));
    setProgress({ current: 0, total: inputs.length });

    // Process in chunks (concurrency)
    const queue = [...inputs];
    const newResults = new Map<string, ImageResult>();

    const worker = async () => {
      while (queue.length > 0) {
        const input = queue.shift();
        if (!input) break;

        const result = await processImage(input);
        newResults.set(result.id, result);
        
        // Update state progressively
        setResults(prev => prev.map(p => p.id === result.id ? result : p));
        setProgress(prev => ({ ...prev, current: prev.current + 1 }));
      }
    };

    const workers = Array(Math.min(config.concurrency, inputs.length))
      .fill(null)
      .map(() => worker());

    await Promise.all(workers);
    setIsProcessing(false);
  };

  const exportResults = () => {
    const dataStr = JSON.stringify(results, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkloom-results-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 p-2 rounded-lg">
                <RefreshCw className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">LinkLoom</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => setActiveTab('config')}
                className={`p-2 rounded-lg transition-colors ${activeTab === 'config' ? 'bg-slate-100 text-primary' : 'text-slate-500 hover:text-slate-900'}`}
                title="Configuration"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={() => setActiveTab('input')}
                className={`p-2 rounded-lg transition-colors ${activeTab === 'input' ? 'bg-slate-100 text-primary' : 'text-slate-500 hover:text-slate-900'}`}
                title="Input Data"
              >
                <Code className="w-5 h-5" />
              </button>
              
              <div className="h-6 w-px bg-slate-200 mx-2"></div>

              <button
                onClick={startProcessing}
                disabled={isProcessing || inputs.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                  isProcessing 
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                  : 'bg-primary text-white hover:bg-blue-700 shadow-sm hover:shadow'
                }`}
              >
                {isProcessing ? (
                   <RefreshCw className="w-4 h-4 animate-spin" /> 
                ) : (
                   <Play className="w-4 h-4 fill-current" />
                )}
                {isProcessing ? 'Processing...' : 'Start Validation'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Warning Banner for API Key */}
        {(!config.googleApiKey || !config.searchEngineId) && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-amber-800">API Configuration Missing</h3>
              <p className="text-sm text-amber-700 mt-1">
                To replace broken images, you must configure your Google Custom Search API Key and Engine ID in settings. 
                Without this, LinkLoom can only validate existing links.
              </p>
              <button onClick={() => setActiveTab('config')} className="text-sm font-medium text-amber-800 underline mt-2 hover:text-amber-900">
                Go to Settings
              </button>
            </div>
          </div>
        )}

        {/* Views */}
        {activeTab === 'config' && (
          <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-6">Configuration</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Google API Key</label>
                <input
                  type="password"
                  value={config.googleApiKey}
                  onChange={(e) => handleConfigChange('googleApiKey', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="AIzaSy..."
                />
                <p className="text-xs text-slate-500 mt-1">Required for image replacement search.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Search Engine ID (cx)</label>
                <input
                  type="text"
                  value={config.searchEngineId}
                  onChange={(e) => handleConfigChange('searchEngineId', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="0123456789..."
                />
                <p className="text-xs text-slate-500 mt-1">Must have 'Image Search' enabled.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Concurrency</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={config.concurrency}
                    onChange={(e) => handleConfigChange('concurrency', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  />
                </div>
                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Timeout (ms)</label>
                   <input
                    type="number"
                    step="1000"
                    value={config.timeout}
                    onChange={(e) => handleConfigChange('timeout', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                   />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'input' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
             <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl flex justify-between items-center">
                   <h3 className="font-medium text-slate-900">Input JSON</h3>
                   <span className="text-xs text-slate-500">{inputs.length} items</span>
                </div>
                <textarea
                  className="flex-1 w-full p-4 font-mono text-sm resize-none focus:outline-none text-slate-700"
                  value={jsonInput}
                  onChange={handleJsonChange}
                  placeholder="Paste your JSON array here..."
                />
             </div>

             <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
                   <h3 className="font-medium text-slate-900">Preview List</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                   {inputs.map((input, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-3 rounded-lg border border-slate-100 hover:border-slate-300 transition-colors">
                         <div className="h-12 w-12 bg-slate-100 rounded border border-slate-200 flex items-center justify-center text-slate-400 text-xs overflow-hidden">
                            {input.url.startsWith('http') ? (
                               <img src={input.url} alt="" className="w-full h-full object-cover opacity-50" onError={(e) => e.currentTarget.style.display='none'} />
                            ) : 'IMG'}
                         </div>
                         <div className="flex-1 min-w-0">
                            <div className="flex justify-between">
                               <h4 className="text-sm font-medium text-slate-900 truncate">{input.id}</h4>
                               <span className="text-xs text-slate-400 font-mono truncate max-w-[100px]">{input.url}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 truncate">{input.context}</p>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          </div>
        )}

        {(activeTab === 'results' || results.length > 0 && activeTab !== 'input' && activeTab !== 'config') && (
          <div className="space-y-6">
            <div className="flex justify-between items-end">
               <StatsCards stats={stats} />
               <button 
                 onClick={exportResults}
                 disabled={results.length === 0}
                 className="mb-6 flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
               >
                 <Download className="w-4 h-4" /> Export JSON
               </button>
            </div>
            <ResultsTable results={results} />
          </div>
        )}

      </main>
    </div>
  );
};

export default App;