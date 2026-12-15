
"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/admin/Sidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminAuthGuard from "@/components/admin/AdminAuthGuard";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <AdminAuthGuard>
      {pathname === "/admin/login" ||
        pathname === "/admin/reset-password" ? (
        <>{children}</>
      ) : (
        <div className="min-h-screen bg-gray-50">
          <Sidebar />

          <div className="min-h-screen pl-64">
            <AdminHeader />

            <main className="p-8">{children}</main>
          </div>
        </div>
      )}
    </AdminAuthGuard>
  );
}
