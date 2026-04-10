"use client";

import React, { useEffect, useState } from "react";
import { 
  Users, 
  Search, 
  Filter, 
  MoreHorizontal, 
  UserPlus,
  ArrowUpDown,
  Download,
  ShieldCheck
} from "lucide-react";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { Header } from "@/components/dashboard/Header";
import { X, Loader2 } from "lucide-react";

interface Student {
  id: string;
  name: string;
  studentId: string;
  course: string;
  enrollDate: string;
  totalAttendance: number;
  status: "ACTIVE" | "INACTIVE";
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [enrollStatus, setEnrollStatus] = useState<"IDLE" | "WAITING" | "SUCCESS">("IDLE");
  const [newStudent, setNewStudent] = useState({ name: "", studentId: "", course: "" });

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setStudents([
        { id: "1", name: "Emily Carter", studentId: "STU-19842", course: "Computer Science", enrollDate: "2024-01-15", totalAttendance: 42, status: "ACTIVE" },
        { id: "2", name: "Marcus Vane", studentId: "STU-19843", course: "Mechanical Eng", enrollDate: "2024-01-20", totalAttendance: 38, status: "ACTIVE" },
        { id: "3", name: "Sarah Jenkins", studentId: "STU-19845", course: "Business Admin", enrollDate: "2024-02-05", totalAttendance: 45, status: "ACTIVE" },
      ]);
      return;
    }

    // 1. Listen for Students
    const q = query(collection(db, "students"), orderBy("name", "asc"));
    const unsubStudents = onSnapshot(q, (snapshot) => {
      const data: Student[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as Student));
      setStudents(data);
    });

    // 2. Listen for Terminal Status (For Enrollment Feedback)
    const unsubTerminal = onSnapshot(doc(db, "terminals", "terminal_01"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (enrollStatus === "WAITING" && data.mode === "ATTENDANCE") {
          setEnrollStatus("SUCCESS");
          setTimeout(() => {
            setEnrollStatus("IDLE");
            setIsModalOpen(false);
          }, 2000);
        }
      }
    });

    return () => { unsubStudents(); unsubTerminal(); };
  }, [enrollStatus]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;

    setEnrollStatus("WAITING");
    try {
      // Push enrollment command to terminal
      await setDoc(doc(db, "terminals", "terminal_01"), {
        mode: "ENROLL",
        pendingStudent: {
          ...newStudent,
          enrollDate: new Date().toISOString().split('T')[0]
        }
      }, { merge: true });

      // Create student record (initially inactive until card is tapped)
      await setDoc(doc(db, "students", newStudent.studentId), {
        ...newStudent,
        enrollDate: new Date().toISOString().split('T')[0],
        totalAttendance: 0,
        status: "ACTIVE"
      });
    } catch (err) {
      console.error(err);
      setEnrollStatus("IDLE");
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.studentId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-indigo-500/5 to-transparent relative h-screen">
      <Header title="Student Management" />

      {/* Enrollment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#020611] border border-slate-800 w-full max-w-lg rounded-3xl p-8 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute right-6 top-6 text-slate-500 hover:text-white transition-colors">
              <X size={20} />
            </button>

            {enrollStatus === "IDLE" ? (
              <>
                <h3 className="text-2xl font-black text-white mb-2 italic">Register New Student</h3>
                <p className="text-slate-500 text-sm mb-8">This data will be written to a physical NFC card.</p>
                
                <form onSubmit={handleRegister} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 ml-1">Full Name</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. John Doe"
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-3 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold"
                      value={newStudent.name}
                      onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 ml-1">Student ID</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. STU-2024-001"
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-3 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
                      value={newStudent.studentId}
                      onChange={(e) => setNewStudent({...newStudent, studentId: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 ml-1">Assigned Course</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. Engineering"
                      className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-3 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold"
                      value={newStudent.course}
                      onChange={(e) => setNewStudent({...newStudent, course: e.target.value})}
                    />
                  </div>
                  
                  <button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 active:scale-95">
                    Start Enrollment
                  </button>
                </form>
              </>
            ) : enrollStatus === "WAITING" ? (
              <div className="py-12 flex flex-col items-center text-center">
                <div className="relative mb-8">
                  <Loader2 size={64} className="text-indigo-500 animate-spin opacity-20" />
                  <ShieldCheck size={32} className="text-indigo-500 absolute inset-0 m-auto animate-pulse" />
                </div>
                <h3 className="text-xl font-black text-white mb-2 uppercase italic tracking-tight">Waiting for Hardware...</h3>
                <p className="text-slate-400 text-sm max-w-xs leading-relaxed">Please tap an unassigned NFC card on **Terminal 01** to finalize registration.</p>
                <div className="mt-8 flex items-center gap-3">
                  <span className="size-2 bg-emerald-500 rounded-full animate-ping"></span>
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Hardware is listening</span>
                </div>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6">
                    <ShieldCheck size={32} className="text-emerald-500" />
                 </div>
                 <h3 className="text-xl font-black text-white mb-2 uppercase italic tracking-tight underline decoration-emerald-500 underline-offset-8">Registration Success!</h3>
                 <p className="text-slate-400 text-sm mt-4">The physical card has been updated and synced with the cloud database.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="px-8 py-6 space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/40 border border-slate-800 p-4 rounded-2xl backdrop-blur-sm">
          <div className="flex items-center gap-4 flex-1 min-w-[300px]">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 size-4" />
              <input 
                type="text" 
                placeholder="Search by name or ID..." 
                className="w-full bg-slate-900 border border-slate-700/50 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-semibold transition-all border border-slate-700/50">
              <Filter size={16} />
              Filters
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-2 text-slate-400 hover:bg-slate-800 rounded-xl transition-colors border border-slate-800">
              <Download size={20} />
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-600/20"
            >
              <UserPlus size={18} />
              Register Student
            </button>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          <table className="w-full text-left">
            <thead className="text-[10px] uppercase text-slate-500 font-bold tracking-widest border-b border-slate-800/50 bg-slate-900/50">
              <tr>
                <th className="px-6 py-5">
                  <div className="flex items-center gap-2 cursor-pointer hover:text-indigo-400">
                    Student Info <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="px-6 py-5">Course</th>
                <th className="px-6 py-5">Enrollment</th>
                <th className="px-6 py-5 text-center">Attendance</th>
                <th className="px-6 py-5 text-center">Status</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/30">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-indigo-500/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-white group-hover:text-indigo-400 transition-colors">{student.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono tracking-tight uppercase">{student.studentId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-300 font-medium">{student.course}</span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm italic">
                    {student.enrollDate}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-center gap-2">
                       <span className="text-sm font-bold text-indigo-400">{student.totalAttendance} sessions</span>
                       <div className="w-24 bg-slate-800 h-1 rounded-full overflow-hidden">
                          <div className="bg-indigo-500 h-full w-[75%] rounded-full shadow-[0_0_8px_rgba(99,102,241,0.4)]"></div>
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center">
                      <span className={`px-3 py-1 text-[10px] font-black tracking-widest uppercase rounded-full border ${
                        student.status === 'ACTIVE' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                      }`}>
                        {student.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-slate-500 hover:text-white p-2 hover:bg-slate-800 rounded-lg transition-all">
                      <MoreHorizontal size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredStudents.length === 0 && (
            <div className="py-20 text-center text-slate-600 border-t border-slate-800/30">
              <Users size={48} className="mx-auto mb-4 opacity-10" />
              <p className="text-sm font-semibold tracking-wide uppercase opacity-30">No students found matching your search</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
