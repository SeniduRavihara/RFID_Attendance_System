"use client";

import React, { useEffect, useState } from "react";
import { 
  Users, 
  Activity, 
  ShieldCheck, 
  Clock,
  AlertCircle
} from "lucide-react";
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot 
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

// Components
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { LiveFeed } from "@/components/dashboard/LiveFeed";
import { AnalyticsChart } from "@/components/dashboard/AnalyticsChart";

// --- Types ---
interface AttendanceLog {
  id: string;
  uid: string;
  studentName: string;
  studentId: string;
  timestamp: any;
  status: "SCANNED" | "LATE" | "ABSENT";
}

export default function DashboardPage() {
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 8420,
    presentToday: 450,
    activeTerminals: 32,
    onTimeRate: "92%",
  });

  // --- Real-time Firestore Listener ---
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    try {
      const q = query(
        collection(db, "logs"), 
        orderBy("timestamp", "desc"), 
        limit(10)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const logData: AttendanceLog[] = [];
        snapshot.forEach((doc) => {
          logData.push({ id: doc.id, ...doc.data() } as AttendanceLog);
        });
        setLogs(logData);
        setIsLive(true);
        if (logData.length > 0) {
          setStats(prev => ({ ...prev, presentToday: 450 + logData.length }));
        }
      }, (error) => {
        console.error("Firestore error:", error);
      });

      return () => unsubscribe();
    } catch (err) {
      console.error(err);
    }
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-indigo-500/5 to-transparent relative h-screen">
      {!isFirebaseConfigured && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-8 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-500 text-xs font-bold uppercase tracking-widest">
            <AlertCircle size={14} />
            Demo Mode Active — Firebase Credentials Missing
          </div>
          <a href="#" className="text-amber-500 text-[10px] font-black underline uppercase tracking-widest">
            Setup Guide
          </a>
        </div>
      )}

      <Header title="Attendance Overview" />

      <div className="px-8 py-6 space-y-8 pb-20">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            label="Total Students" 
            value={stats.totalStudents.toLocaleString()} 
            icon={<Users className="text-blue-500" />} 
            trend="+12 since last term"
          />
          <StatCard 
            label="Present Today" 
            value={stats.presentToday.toLocaleString()} 
            icon={<Activity className="text-emerald-500" />} 
            trend="88% Present"
            progress={88}
          />
          <StatCard 
            label="Active Terminals" 
            value={`${stats.activeTerminals}/32`} 
            icon={<ShieldCheck className="text-indigo-500" />} 
            trend={isLive ? "Status: Live Syncing" : "Status: Manual Mode"}
            statusColor={isLive ? "bg-emerald-500" : "bg-slate-500"}
          />
          <StatCard 
            label="On-Time Rate" 
            value={stats.onTimeRate} 
            icon={<Clock className="text-amber-500" />} 
            trend="Daily average"
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <LiveFeed logs={logs} />
          <AnalyticsChart />
        </div>
      </div>
      
      <div className="absolute bottom-4 right-8 text-[10px] font-bold text-slate-700 uppercase tracking-widest">
        Build v1.0.42 • Academia RFID Security
      </div>
    </div>
  );
}
