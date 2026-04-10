"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { 
  Users, 
  Activity, 
  ShieldCheck, 
  Settings, 
  User,
  Calendar 
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  
  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <aside className="w-64 border-r border-slate-800 bg-[#020611]/50 backdrop-blur-xl flex flex-col pt-8 h-screen sticky top-0">
      <div className="px-6 mb-10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
          <ShieldCheck className="text-white size-5" />
        </div>
        <span className="font-bold text-xl tracking-tight text-white uppercase italic">ACADEMIA RFID</span>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        <Link href="/">
          <NavItem icon={<Activity size={20} />} label="Overview" active={isActive("/")} />
        </Link>
        <Link href="/students">
          <NavItem icon={<Users size={20} />} label="Students" active={isActive("/students")} />
        </Link>
        <Link href="/schedule">
          <NavItem icon={<Calendar size={20} />} label="Schedule" active={isActive("/schedule")} />
        </Link>
        <Link href="/terminals">
          <NavItem icon={<ShieldCheck size={20} />} label="Terminals" active={isActive("/terminals")} />
        </Link>
        <Link href="/settings">
          <NavItem icon={<Settings size={20} />} label="Settings" active={isActive("/settings")} />
        </Link>
      </nav>

      <div className="p-4 mt-auto border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-3 rounded-xl hover:bg-slate-800/50 transition-colors cursor-pointer text-slate-400">
          <User size={20} />
          <span className="text-sm font-medium">Administrator</span>
        </div>
      </div>
    </aside>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`
      flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer group
      ${active ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-600/20' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}
    `}>
      {icon}
      <span className="text-sm font-semibold">{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,1)]"></div>}
    </div>
  );
}
