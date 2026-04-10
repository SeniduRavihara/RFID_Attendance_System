"use client";

import React from "react";
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  LayoutGrid, 
  List,
  MoreVertical
} from "lucide-react";
import { Header } from "@/components/dashboard/Header";

const classes = [
  { id: 1, name: "Web Development", time: "08:00 AM - 10:00 AM", hall: "Lab 01", instructor: "Dr. Smith", status: "COMPLETED", attendees: 42, color: "bg-indigo-500" },
  { id: 2, name: "Machine Learning", time: "10:30 AM - 12:30 PM", hall: "Lecture Hall 4", instructor: "Prof. White", status: "ONGOING", attendees: 31, color: "bg-emerald-500" },
  { id: 3, name: "Cyber Security", time: "01:30 PM - 03:30 PM", hall: "Lab 04", instructor: "Dr. Black", status: "UPCOMING", attendees: 0, color: "bg-amber-500" },
  { id: 4, name: "Database Systems", time: "04:00 PM - 06:00 PM", hall: "Hall G", instructor: "Mrs. Grey", status: "UPCOMING", attendees: 0, color: "bg-purple-500" },
];

export default function SchedulePage() {
  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-indigo-500/5 to-transparent relative h-screen">
      <Header title="Attendance Schedule" />

      <div className="px-8 py-6 space-y-8">
        {/* Calendar Navigation */}
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                    <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors border border-slate-700/50">
                        <ChevronLeft size={18} />
                    </button>
                    <h2 className="text-xl font-black text-white px-2">October 2024</h2>
                    <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors border border-slate-700/50">
                        <ChevronRight size={18} />
                    </button>
                </div>
                <button className="text-xs font-bold text-indigo-400 uppercase tracking-widest hover:text-indigo-300">Today</button>
            </div>

            <div className="flex items-center gap-4">
                <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center">
                    <button className="p-2 bg-indigo-600 text-white rounded-lg"><LayoutGrid size={16} /></button>
                    <button className="p-2 text-slate-500 hover:text-white"><List size={16} /></button>
                </div>
                <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/20">
                    <Plus size={18} />
                    Plan Session
                </button>
            </div>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 gap-4">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                <div key={day} className="text-center py-2">
                    <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${i === 2 ? 'text-indigo-400' : 'text-slate-600'}`}>{day}</span>
                    <div className={`text-lg font-black mt-1 ${i === 2 ? 'text-indigo-400' : 'text-slate-400'}`}>{21 + i}</div>
                </div>
            ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
            {/* Today's Timeline */}
            <div className="space-y-6">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-500 mb-6 flex items-center gap-2">
                    <Clock size={16} />
                    Active Timeline
                </h3>
                
                <div className="space-y-4 relative before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                    {classes.map((c) => (
                        <div key={c.id} className="relative pl-12 group">
                            {/* Connector Circle */}
                            <div className={`absolute left-0 top-3 size-[36px] rounded-xl border-4 border-[#020611] ${c.color} flex items-center justify-center z-10 group-hover:scale-110 transition-transform`}>
                                <CalendarIcon size={14} className="text-white" />
                            </div>

                            <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 hover:bg-slate-900/60 hover:border-indigo-500/20 transition-all flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{c.time}</span>
                                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                                            c.status === 'ONGOING' ? 'bg-emerald-500/10 text-emerald-400 animate-pulse' : 
                                            c.status === 'COMPLETED' ? 'bg-slate-600/10 text-slate-500' : 'bg-slate-800 text-slate-400'
                                        }`}>
                                            {c.status}
                                        </span>
                                    </div>
                                    <h4 className="text-lg font-bold text-white tracking-tight uppercase">{c.name}</h4>
                                    <div className="flex items-center gap-4 mt-1">
                                        <span className="text-xs text-slate-500 font-bold">{c.instructor}</span>
                                        <span className="text-xs text-slate-500">•</span>
                                        <span className="text-xs text-slate-400 italic">Hall: {c.hall}</span>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <div className="text-xl font-black text-white tracking-tighter">{c.attendees > 0 ? c.attendees : '--'}</div>
                                    <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mt-1">Attendees</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Quick Summary / Right Panel */}
            <div className="space-y-8">
                <div className="bg-indigo-600 rounded-3xl p-8 relative overflow-hidden shadow-2xl shadow-indigo-600/20">
                     <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                     <h3 className="text-xl font-bold text-white mb-2 italic">Pro-Tip for Admins</h3>
                     <p className="text-indigo-100/70 text-sm leading-relaxed mb-6 font-medium">You can set automatic "Late" triggers in Settings. Cards scanned after the first 15 mins of a session will be flagged red in the live feed.</p>
                     <button className="bg-white text-indigo-600 px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest hover:bg-indigo-50 transition-colors">Configure Triggers</button>
                </div>

                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-8">
                     <div className="flex items-center justify-between mb-8">
                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Hall Availability</h3>
                        <MoreVertical size={16} className="text-slate-600" />
                     </div>
                     
                     <div className="space-y-6">
                        {['Main Auditorium', 'Lab 01', 'Hall C'].map((hall, i) => (
                            <div key={hall} className="flex items-center justify-between group cursor-pointer">
                                <div className="flex items-center gap-4">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <span className="text-sm font-bold text-slate-300 group-hover:text-white">{hall}</span>
                                </div>
                                <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest tracking-widest">Available</span>
                            </div>
                        ))}
                     </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
