"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  PenTool,
  FileEdit,
  FileText,
  BarChart3,
  XCircle,
  Home,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/questions", label: "题库", icon: BookOpen },
  { href: "/practice", label: "专项练习", icon: PenTool },
  { href: "/essay", label: "申论练习", icon: FileEdit },
  { href: "/exam", label: "模拟考试", icon: FileText },
  { href: "/statistics", label: "统计分析", icon: BarChart3 },
  { href: "/mistakes", label: "错题本", icon: XCircle },
];

function SidebarContent() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-4">
      <div className="mb-6 px-3">
        <h1 className="text-xl font-bold text-[var(--primary)]">公考刷题</h1>
        <p className="text-xs text-[var(--muted-foreground)]">行测 · 申论 · 真题</p>
      </div>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-[var(--border)] md:bg-[var(--card)]">
      <SidebarContent />
    </aside>
  );
}

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile header */}
      <div className="md:hidden flex items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <h1 className="text-lg font-bold text-[var(--primary)]">公考刷题</h1>
        <button
          onClick={() => setOpen(!open)}
          className="rounded-lg p-2 hover:bg-[var(--accent)]"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setOpen(false)}>
          <div
            className="absolute left-0 top-0 h-full w-64 bg-[var(--card)] shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
}
