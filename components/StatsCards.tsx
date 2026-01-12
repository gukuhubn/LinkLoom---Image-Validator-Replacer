import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { ProcessingStats } from '../types';

interface StatsCardsProps {
  stats: ProcessingStats;
}

const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const percentage = stats.total > 0 ? Math.round((stats.processed / stats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-500 text-sm font-medium">Progress</span>
          <Loader2 className="w-4 h-4 text-primary animate-spin-slow" />
        </div>
        <div className="text-2xl font-bold text-slate-900">{percentage}%</div>
        <div className="text-xs text-slate-400 mt-1">{stats.processed} / {stats.total} Processed</div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-500 text-sm font-medium">Valid</span>
          <CheckCircle className="w-4 h-4 text-success" />
        </div>
        <div className="text-2xl font-bold text-success">{stats.valid}</div>
        <div className="text-xs text-slate-400 mt-1">Images confirmed</div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-500 text-sm font-medium">Replaced</span>
          <AlertTriangle className="w-4 h-4 text-warning" />
        </div>
        <div className="text-2xl font-bold text-warning">{stats.replaced}</div>
        <div className="text-xs text-slate-400 mt-1">Broken links fixed</div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-500 text-sm font-medium">Failed</span>
          <XCircle className="w-4 h-4 text-danger" />
        </div>
        <div className="text-2xl font-bold text-danger">{stats.failed}</div>
        <div className="text-xs text-slate-400 mt-1">Could not fix</div>
      </div>
    </div>
  );
};

export default StatsCards;