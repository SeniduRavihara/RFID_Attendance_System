import React from "react";
import { Search, Bell } from "lucide-react";
import { format } from "date-fns";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="h-20 px-8 flex items-center justify-between sticky top-0 bg-[#020611]/80 backdrop-blur-md z-10">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        <p className="text-slate-500 text-sm">{format(new Date(), "EEEE, MMMM do, yyyy")}</p>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 size-4" />
          <input 
            type="text" 
            placeholder="Search scans..." 
            className="bg-slate-900/50 border border-slate-700/50 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all w-64 text-white placeholder:text-slate-600"
          />
        </div>
        <button className="relative p-2 text-slate-400 hover:bg-slate-800 rounded-full transition-colors border border-transparent hover:border-slate-700">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-[#020611]"></span>
        </button>
      </div>
    </header>
  );
}
