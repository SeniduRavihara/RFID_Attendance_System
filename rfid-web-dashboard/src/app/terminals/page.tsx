"use client";

import React, { useEffect, useState } from "react";
import { 
  ShieldCheck, 
  Wifi, 
  WifiOff, 
  MapPin, 
  Clock, 
  RefreshCw,
  Cpu,
  ArrowRight
} from "lucide-react";
import { Header } from "@/components/dashboard/Header";

interface Terminal {
  id: string;
  name: string;
  location: string;
  lastSeen: string;
  status: "ONLINE" | "OFFLINE";
  ip: string;
  firmware: string;
  signal: number;
}

export default function TerminalsPage() {
  const [terminals, setTerminals] = useState<Terminal[]>([
    { id: "1", name: "Main Entrance", location: "Block A - Ground Floor", lastSeen: "2 mins ago", status: "ONLINE", ip: "192.168.1.45", firmware: "v1.4.2", signal: 88 },
    { id: "2", name: "Science Lab", location: "Block B - 2nd Floor", lastSeen: "5 mins ago", status: "ONLINE", ip: "192.168.1.48", firmware: "v1.4.2", signal: 72 },
    { id: "3", name: "Library North", location: "Block C - 1st Floor", lastSeen: "14 hours ago", status: "OFFLINE", ip: "192.168.1.52", firmware: "v1.4.1", signal: 0 },
    { id: "4", name: "Guest Lounge", location: "Main Hall", lastSeen: "Just now", status: "ONLINE", ip: "192.168.1.60", firmware: "v1.4.2", signal: 94 },
  ]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshAll = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1500);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-indigo-500/5 to-transparent relative h-screen">
      <Header title="Device Terminals" />

      <div className="px-8 py-6 space-y-8">
        {/* Device Summary */}
        <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-500">Active Infrastructure</h2>
            <button 
                onClick={refreshAll}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-xs font-bold transition-all border border-indigo-600/20"
            >
                <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
                Ping All Devices
            </button>
        </div>

        {/* Terminals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {terminals.map((terminal) => (
            <div key={terminal.id} className="bg-slate-900/40 border border-slate-800 rounded-[32px] p-8 hover:border-indigo-500/30 transition-all group relative overflow-hidden">
               {/* Background Decorative Element */}
               <div className={`absolute -right-12 -top-12 size-40 blur-[100px] opacity-10 rounded-full ${terminal.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>

               <div className="flex items-start justify-between relative z-10">
                  <div className="flex items-center gap-4">
                    <div className={`p-4 rounded-2xl ${terminal.status === 'ONLINE' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-slate-800 border-slate-700'} border flex items-center justify-center`}>
                      <Cpu size={24} className={terminal.status === 'ONLINE' ? 'text-emerald-500' : 'text-slate-500'} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-white tracking-tight">{terminal.name}</h3>
                        <div className="flex items-center gap-2 text-slate-500 text-xs mt-1 font-bold italic">
                            <MapPin size={12} />
                            {terminal.location}
                        </div>
                    </div>
                  </div>

                  <div className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase border ${
                    terminal.status === 'ONLINE' 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
                    : 'bg-red-500/10 text-red-400 border-red-500/20'
                  }`}>
                    {terminal.status === 'ONLINE' ? (
                        <span className="flex items-center gap-2">
                            <span className="size-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                            Online
                        </span>
                    ) : (
                        <span className="flex items-center gap-2">
                            <span className="size-1.5 bg-red-500 rounded-full"></span>
                            Offline
                        </span>
                    )}
                  </div>
               </div>

               <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800 pt-8 relative z-10">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Network IP</span>
                    <span className="text-xs font-mono font-bold text-slate-300">{terminal.ip}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Firmware</span>
                    <span className="text-xs font-bold text-indigo-400">{terminal.firmware}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Signal Strength</span>
                    <div className="flex items-center gap-2">
                        {terminal.signal > 0 ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
                        <span className="text-xs font-bold text-white">{terminal.signal}%</span>
                    </div>
                  </div>
               </div>

               <div className="mt-8 flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Clock size={14} />
                    <span className="text-[10px] font-bold uppercase tracking-widest italic">Last Sync: {terminal.lastSeen}</span>
                  </div>
                  <button className="flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors group/btn">
                    Terminal Details
                    <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                  </button>
               </div>
            </div>
          ))}

          {/* Add New Terminal CTA */}
          <div className="bg-[#020611] border-2 border-dashed border-slate-800 rounded-[32px] p-8 flex flex-col items-center justify-center gap-4 hover:border-indigo-500/50 transition-all group cursor-pointer h-full min-h-[200px]">
             <div className="p-4 bg-slate-900 rounded-full group-hover:scale-110 transition-transform">
                <ShieldCheck size={32} className="text-slate-700 group-hover:text-indigo-500" />
             </div>
             <div className="text-center">
                <span className="text-sm font-bold text-slate-500 group-hover:text-white block">Add New PN532 Node</span>
                <span className="text-[10px] text-slate-700 font-bold uppercase tracking-widest mt-1 block">Hardware Provisioning</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
