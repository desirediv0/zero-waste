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

  const isAuthPage =
    pathname === "/admin/login" ||
    pathname === "/admin/reset-password";

  return (
    <AdminAuthGuard>
      {isAuthPage ? (
        <>{children}</>
      ) : (
        <div className="min-h-screen bg-gray-50">
          <Sidebar />

          <div className="min-h-screen md:pl-64">
            <AdminHeader />

            <main className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
              {children}
            </main>
          </div>
        </div>
      )}
    </AdminAuthGuard>
  );
}