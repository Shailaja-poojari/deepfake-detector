import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  UploadCloud, 
  Camera, 
  History, 
  LogOut, 
  ShieldCheck 
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/upload", label: "Video Analysis", icon: UploadCloud },
    { href: "/webcam", label: "Live Detection", icon: Camera },
    { href: "/history", label: "Analysis History", icon: History },
  ];

  return (
    <div className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-100 border-r border-slate-800 min-h-screen">
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="bg-primary/20 p-2 rounded-lg">
          <ShieldCheck className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight font-sans">DeepTruth AI</h1>
          <p className="text-xs text-slate-400">Forensic Analysis Tool</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group",
              isActive 
                ? "bg-primary text-white shadow-lg shadow-primary/20" 
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            )}>
              <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold">
            {user?.username.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{user?.username}</p>
            <p className="text-xs text-slate-500">Analyst Level 1</p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function MobileHeader() {
  return (
    <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center sticky top-0 z-50">
       <div className="flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-primary" />
        <span className="font-bold">DeepTruth AI</span>
      </div>
      {/* Simple mobile menu could go here */}
    </div>
  );
}
