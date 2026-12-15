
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

        if (active) router.replace("/admin/login");
        return;
      }

      setAuthorized(true);
      setChecking(false);
    }

    verifyAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        router.replace("/admin/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router, isPublicAuthPage]);

  if (isPublicAuthPage) {
    return <>{children}</>;
  }

  if (checking || !authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-medium text-slate-600">
          Verifying administrator access...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
