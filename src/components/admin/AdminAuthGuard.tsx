
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const isPublicAuthPage =
    pathname === "/admin/login" ||
    pathname === "/admin/reset-password";

  useEffect(() => {
    if (isPublicAuthPage) {
      setChecking(false);
      setAuthorized(false);
      return;
    }

    let active = true;

    async function verifyAdmin() {
      setChecking(true);
      setAuthorized(false);

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (sessionError || !session?.user) {
          router.replace("/admin/login");
          return;
        }

        const { data: admin, error } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (!active) return;

        if (error || !admin) {
          await supabase.auth.signOut();

          if (active) {
            router.replace("/admin/login");
          }

          return;
        }

        setAuthorized(true);
      } catch (error) {
        console.error("Admin authentication error:", error);

        if (active) {
          router.replace("/admin/login");
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    verifyAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setAuthorized(false);
        router.replace("/admin/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router, isPublicAuthPage]);

  // Public authentication pages
  if (isPublicAuthPage) {
    return <>{children}</>;
  }

  // Professional authentication loading screen
  if (checking || !authorized) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f8f5] px-4">

        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-green-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl" />

        {/* Loading Card */}
        <div className="relative w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-xl shadow-green-900/5 sm:p-10">

          {/* Brand Icon */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14532d] text-3xl text-white shadow-lg shadow-green-900/20">
            ♻
          </div>

          {/* Brand Name */}
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-gray-900">
            Zero Waste India
          </h1>

          <p className="mt-1 text-sm font-medium text-gray-500">
            Administration Portal
          </p>

          {/* Loading Indicator */}
          <div className="mt-9 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-green-100 border-t-[#14532d]" />
          </div>

          {/* Status */}
          <h2 className="mt-5 text-sm font-semibold text-gray-800">
            Verifying Administrator Access
          </h2>

          <p className="mt-2 text-xs leading-6 text-gray-500">
            Please wait while we securely verify your
            administrator credentials.
          </p>

          {/* Security Footer */}
          <div className="mt-7 flex items-center justify-center gap-2 border-t border-gray-100 pt-5 text-xs text-gray-400">
            <span className="text-green-700">●</span>
            Secure Administrator Authentication
          </div>
        </div>

      </div>
    );
  }

  return <>{children}</>;
}
