import React from "react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { ChevronRight } from "lucide-react";

const charData = [
  { name: "Mon", count: 420 },
  { name: "Tue", count: 510 },
  { name: "Wed", count: 480 },
  { name: "Thu", count: 620 },
  { name: "Fri", count: 590 },
  { name: "Sat", count: 310 },
  { name: "Sun", count: 120 },
];

export function AnalyticsChart() {
  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 flex flex-col shadow-xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">Student Statistics</h3>
          <p className="text-slate-500 text-sm">Weekly attendance overview</p>
        </div>
        <div className="bg-slate-800/80 border border-slate-700/50 rounded-lg px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Last 7 days
        </div>
      </div>

      <div className="flex-1 min-h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={charData}>
            <defs>
              <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} opacity={0.5} />
            <XAxis 
              dataKey="name" 
              stroke="#475569" 
              fontSize={10} 
              tickLine={false} 
              axisLine={false} 
              dy={10}
            />
            <YAxis 
              stroke="#475569" 
              fontSize={10} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={(value) => `${value}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#0f172a', 
                borderColor: '#1e293b', 
                borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.1)',
                backdropFilter: 'blur(8px)'
              }}
              itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
            />
            <Area 
              type="monotone" 
              dataKey="count" 
              stroke="#818cf8" 
              strokeWidth={4}
              fillOpacity={1} 
              fill="url(#colorCount)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-8 space-y-5">
        <div className="flex items-center justify-between bg-slate-900/50 p-4 rounded-2xl border border-slate-800/50">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Peak Attendance</span>
            <span className="text-sm font-bold text-white">Thursday (620 scans)</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">
            85%
          </div>
        </div>
        
        <button className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 group">
          View Detailed Analytics
          <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
