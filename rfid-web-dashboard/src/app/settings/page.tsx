"use client";

import React, { useState } from "react";
import { 
  Settings, 
  Key, 
  Database, 
  Bell, 
  Shield, 
  Save, 
  Eye, 
  EyeOff,
  Cloud,
  Terminal,
  ChevronRight
} from "lucide-react";
import { Header } from "@/components/dashboard/Header";

export default function SettingsPage() {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-indigo-500/5 to-transparent relative h-screen">
      <Header title="Dashboard Settings" />

      <div className="max-w-4xl px-8 py-10 space-y-10">
        {/* Section: Firebase Cloud Console */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-indigo-600/10 rounded-lg">
                <Cloud size={20} className="text-indigo-400" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight uppercase">Cloud Integration</h2>
          </div>
          
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Firebase Project ID</label>
                <input 
                  type="text" 
                  defaultValue="rfid-attendance-sys-742a"
                  className="w-full bg-slate-900/80 border border-slate-700/50 rounded-2xl py-3 px-5 text-sm font-bold text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-mono"
                />
             </div>

             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Web API Key</label>
                <div className="relative">
                  <input 
                    type={showKey ? "text" : "password"} 
                    defaultValue="AIzaSyA_example_key_x892"
                    className="w-full bg-slate-900/80 border border-slate-700/50 rounded-2xl py-3 px-5 text-sm font-bold text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-mono"
                  />
                  <button 
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                  >
                    {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
             </div>
             
             <div className="flex items-center justify-between p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl">
                <div className="flex items-center gap-3">
                    <Database size={18} className="text-indigo-500" />
                    <div>
                        <div className="text-sm font-bold text-white">Firestore Persistence</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Global Sync Active</div>
                    </div>
                </div>
                <div className="w-12 h-6 bg-indigo-600 rounded-full flex items-center px-1">
                    <div className="size-4 bg-white rounded-full ml-auto shadow-sm"></div>
                </div>
             </div>
          </div>
        </section>

        {/* Section: Terminal Auth */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-emerald-600/10 rounded-lg">
                <Terminal size={20} className="text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight uppercase">Hardware Security</h2>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-8 space-y-6">
             <div className="flex items-start justify-between">
                <div>
                   <h3 className="text-sm font-bold text-white mb-1">Mifare Authentication Key (Key A)</h3>
                   <p className="text-xs text-slate-500 leading-relaxed max-w-sm font-medium">This key must match the firmware code on your ESP32 units to read/write secure card sectors.</p>
                </div>
                <code className="bg-slate-800 px-3 py-1.5 rounded-lg text-xs font-black text-slate-300">0xFF FF FF FF FF FF</code>
             </div>
             
             <div className="border-t border-slate-800/50 pt-6 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <Key size={18} className="text-slate-600" />
                    <span className="text-sm font-bold text-slate-300 uppercase tracking-widest text-[10px]">Rotate Master Hardware Key</span>
                 </div>
                 <ChevronRight size={18} className="text-slate-600 cursor-pointer" />
             </div>
          </div>
        </section>

        {/* Section: Notifications */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-amber-600/10 rounded-lg">
                <Bell size={20} className="text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight uppercase">Admin Notifications</h2>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-8 space-y-4">
             <div className="flex items-center justify-between py-2">
                <span className="text-sm font-bold text-slate-300">Device Offline Alerts</span>
                <div className="w-12 h-6 bg-slate-800 rounded-full flex items-center px-1">
                    <div className="size-4 bg-slate-500 rounded-full"></div>
                </div>
             </div>
             <div className="flex items-center justify-between py-2">
                <span className="text-sm font-bold text-slate-300">Late Scan Email Reports</span>
                <div className="w-12 h-6 bg-slate-800 rounded-full flex items-center px-1">
                    <div className="size-4 bg-slate-500 rounded-full"></div>
                </div>
             </div>
          </div>
        </section>

        {/* Action Bar */}
        <div className="flex items-center justify-end gap-3 pt-4">
            <button className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest">Discard Changes</button>
            <button className="flex items-center gap-2 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 group">
                <Save size={18} className="group-hover:scale-110 transition-transform" />
                Apply Configuration
            </button>
        </div>
      </div>
    </div>
  );
}
