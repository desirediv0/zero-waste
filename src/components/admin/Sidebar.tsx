
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

const menuItems = [
  { name: "Dashboard", href: "/admin", icon: "▦" },
  { name: "Partners", href: "/admin/partners", icon: "♙" },
  { name: "Pickup Requests", href: "/admin/pickups", icon: "♧" },
  { name: "Scrap Rates", href: "/admin/scrap-rates", icon: "♻" },
  { name: "Settings", href: "/admin/settings", icon: "⚙" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col bg-[#14532d] text-white">

      {/* Logo */}
      <div className="border-b border-white/10 px-6 py-7">
        <h2 className="text-2xl font-bold tracking-tight">
          zero-waste
        </h2>
        <p className="mt-1 text-sm text-green-200">
          Administration Panel
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
        {menuItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/admin" &&
              pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-white text-green-900 shadow-sm"
                  : "text-green-100 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 px-6 py-5">
        <p className="text-sm font-medium">Zero Waste India</p>
        <p className="mt-1 text-xs text-green-200">
          Admin Dashboard
        </p>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>↪</span>
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>

    </aside>
  );
}
