import { Link, useLocation } from "wouter";
import { Settings, LayoutTemplate, Trophy, Medal } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "General Settings", icon: Settings },
    { href: "/panels", label: "Panel Editor", icon: LayoutTemplate },
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { href: "/rewards", label: "Role Rewards", icon: Medal },
  ];

  return (
    <div className="flex h-screen w-full bg-[#313338] text-[#DBDEE1] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#2B2D31] flex flex-col shrink-0 border-r border-[#1E1F22]">
        <div className="p-6">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-[#5865F2] flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            TicketBot
          </h1>
          <p className="text-xs text-[#949BA4] mt-2 ml-1">Configuration Dashboard</p>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href} 
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors relative group",
                  isActive 
                    ? "bg-[#3F4147] text-white" 
                    : "text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-[#949BA4] group-hover:text-[#DBDEE1]")} />
                {item.label}
                {isActive && (
                  <motion.div 
                    layoutId="active-nav"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-[#313338] relative">
        <div className="max-w-5xl mx-auto p-8 pb-20">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
