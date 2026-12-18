
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close sidebar after navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close sidebar when pressing Escape.
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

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
    <>
      {/* Mobile Hamburger Button - visible only when sidebar is closed */}
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-expanded={false}
          className="fixed left-4 top-4 z-[70] flex h-11 w-11 items-center justify-center rounded-lg bg-[#14532d] text-2xl text-white shadow-lg transition hover:bg-[#166534] md:hidden"
        >
          ☰
        </button>
      )}

      {/* Mobile Background Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[45] bg-black/50 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`fixed left-0 top-0 z-[50] flex h-screen w-64 max-w-[85vw] flex-col overflow-hidden bg-[#14532d] text-white shadow-xl transition-transform duration-300 ease-in-out ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="flex min-h-[136px] shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-7">
          <div className="min-w-0 flex-1">
            <h2 className="whitespace-nowrap text-2xl font-bold tracking-tight">
              zero-waste
            </h2>

            <p className="mt-1 whitespace-nowrap text-sm text-green-200">
              Administration Panel
            </p>
          </div>

          {/* Mobile Close Button */}
          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-2xl leading-none text-white hover:bg-white/10 md:hidden"
            >
              ×
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-6">
          {menuItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-white text-green-900 shadow-sm"
                    : "text-green-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="shrink-0 text-xl">
                  {item.icon}
                </span>

                <span className="whitespace-nowrap">
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/10 px-5 py-5">
          <p className="text-sm font-medium">
            Zero Waste India
          </p>

          <p className="mt-1 text-xs text-green-200">
            Admin Dashboard
          </p>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>↪</span>
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}
