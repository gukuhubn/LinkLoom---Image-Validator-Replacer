import React from 'react';
import { ExternalLink, RefreshCw, Check, X, Search } from 'lucide-react';
import { ImageResult } from '../types';

interface ResultsTableProps {
  results: ImageResult[];
}

const StatusBadge: React.FC<{ status: ImageResult['status'] }> = ({ status }) => {
  const styles = {
    pending: 'bg-slate-100 text-slate-600',
    valid: 'bg-green-100 text-green-700',
    replaced: 'bg-amber-100 text-amber-700',
    failed: 'bg-red-100 text-red-700',
    skipped: 'bg-gray-100 text-gray-500',
  };

  const labels = {
    pending: 'Pending',
    valid: 'Valid',
    replaced: 'Replaced',
    failed: 'Failed',
    skipped: 'Skipped',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${styles[status]}`}>
      {labels[status]}
    </span>
  );
};

const ResultsTable: React.FC<ResultsTableProps> = ({ results }) => {
  if (results.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
        <p className="text-slate-500">No results yet. Start processing to see details.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Original</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Result</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Details</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {results.map((result) => (
              <tr key={result.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                  {result.id}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <StatusBadge status={result.status} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 flex-shrink-0 bg-slate-100 rounded-md overflow-hidden border border-slate-200 flex items-center justify-center">
                       {result.status === 'valid' ? (
                          <img src={result.originalUrl} alt="Original" className="h-full w-full object-cover" />
                       ) : (
                          <X className="w-4 h-4 text-red-400" />
                       )}
                    </div>
                    <div className="max-w-xs truncate text-xs text-slate-500" title={result.originalUrl}>
                      <a href={result.originalUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-1">
                         Link <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {result.newUrl ? (
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 flex-shrink-0 bg-slate-100 rounded-md overflow-hidden border border-slate-200">
                        <img src={result.newUrl} alt="Replacement" className="h-full w-full object-cover" />
                      </div>
                      <div className="max-w-xs truncate text-xs text-slate-500" title={result.newUrl}>
                        <a href={result.newUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-1">
                          New Link <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">-</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="text-xs text-slate-500">
                    {result.error && (
                      <div className="text-red-500 mb-1 flex items-center gap-1">
                         <X className="w-3 h-3" /> {result.error}
                      </div>
                    )}
                    {result.searchQuery && (
                      <div className="text-indigo-500 flex items-center gap-1" title={`Search Query: ${result.searchQuery}`}>
                        <Search className="w-3 h-3" /> Replaced via search
                      </div>
                    )}
                    {result.status === 'valid' && (
                       <div className="text-green-600 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Validated (200 OK)
                       </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ResultsTable;