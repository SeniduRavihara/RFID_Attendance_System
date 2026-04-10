import React from "react";
import { MoreVertical, Activity } from "lucide-react";
import { format } from "date-fns";

interface AttendanceLog {
  id: string;
  uid: string;
  studentName: string;
  studentId: string;
  timestamp: any;
  status?: "SCANNED" | "LATE" | "ABSENT";
}

interface LiveFeedProps {
  logs: AttendanceLog[];
}

export function LiveFeed({ logs }: LiveFeedProps) {
  return (
    <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden flex flex-col h-[600px] shadow-2xl">
      <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/20">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Live Attendance Feed</h2>
          <p className="text-slate-500 text-sm">Real-time scan events from all terminals</p>
        </div>
        <button className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-xl">
          <MoreVertical size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <table className="w-full text-left">
          <thead className="text-[10px] uppercase text-slate-500 font-bold tracking-widest border-b border-slate-800/50 bg-slate-900/50 sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              <th className="px-6 py-4">Student Name</th>
              <th className="px-6 py-4">Student ID</th>
              <th className="px-6 py-4 text-right">Time</th>
              <th className="px-6 py-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/30">
            {logs.length > 0 ? logs.map((log) => (
              <tr key={log.id} className="hover:bg-indigo-500/5 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs">
                      {log.studentName.charAt(0)}
                    </div>
                    <div className="font-semibold text-white group-hover:text-indigo-400 transition-colors uppercase tracking-tight">
                      {log.studentName}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-400 text-xs font-mono">ID: {log.studentId}</td>
                <td className="px-6 py-4 text-right text-slate-500 text-sm font-medium">
                  {log.timestamp && typeof log.timestamp.toDate === 'function' 
                    ? format(log.timestamp.toDate(), "h:mm a") 
                    : format(new Date(), "h:mm a")}
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-center">
                    <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-black tracking-widest uppercase rounded-full border border-indigo-500/20 shadow-[0_0_10px_rgba(99,102,241,0.1)]">
                      {log.status || 'SCANNED'}
                    </span>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={4} className="px-6 py-24 text-center text-slate-600">
                  <div className="flex flex-col items-center">
                    <div className="relative mb-4">
                      <Activity className="size-12 opacity-10 animate-pulse" />
                      <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-10 rounded-full"></div>
                    </div>
                    <p className="text-sm font-semibold tracking-wide uppercase opacity-30">Monitoring NFC Traffic...</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
