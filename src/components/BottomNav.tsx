"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  admin?: boolean;
};

const ITEMS: NavItem[] = [
  { href: "/map", label: "Map", icon: "🗺️" },
  { href: "/my-reservations", label: "My bookings", icon: "📅" },
  { href: "/profile", label: "Profile", icon: "👤" },
  { href: "/admin", label: "Admin", icon: "🛠️", admin: true },
];

export function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.admin || role === "ADMIN");

  return (
    <nav className="fixed bottom-0 inset-x-0 border-t border-slate-200 bg-white/95 backdrop-blur z-20">
      <div className="max-w-2xl mx-auto grid grid-cols-4 safe-pb">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-2.5 gap-0.5 text-[11px] font-medium",
                active ? "text-slate-900" : "text-slate-500",
              )}
            >
              <span className="text-xl leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
