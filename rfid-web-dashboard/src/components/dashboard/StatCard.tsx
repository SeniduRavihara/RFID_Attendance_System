import React from "react";

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
  progress?: number;
  statusColor?: string;
}

export function StatCard({ 
  label, 
  value, 
  icon, 
  trend, 
  progress, 
  statusColor 
}: StatCardProps) {
  return (
    <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-3xl hover:border-indigo-500/30 transition-all hover:bg-slate-900/60 group">
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-slate-800 rounded-2xl group-hover:scale-110 transition-transform">
          {icon}
        </div>
        {statusColor && (
          <div className="flex items-center gap-2">
            <div className={`size-2 rounded-full ${statusColor} animate-pulse`}></div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active</span>
          </div>
        )}
      </div>
      <div>
        <div className="text-3xl font-black text-white mb-1 tracking-tight">{value}</div>
        <div className="text-sm font-bold text-slate-400 mb-2">{label}</div>
        <div className="text-[11px] text-slate-600 font-bold uppercase tracking-wide">{trend}</div>
      </div>
      {progress !== undefined && (
        <div className="mt-4 w-full bg-slate-800 h-1 rounded-full overflow-hidden">
          <div 
            className="bg-emerald-500 h-full rounded-full transition-all" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      )}
    </div>
  );
}
