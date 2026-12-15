
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const checkPartner = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        if (active) {
          setAuthorized(false);
          setChecking(false);

          if (pathname !== "/partner/login") {
            router.replace("/partner/login");
          }
        }
        return;
      }

      const { data: partner, error } = await supabase
        .from("partners")
        .select("id, status")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error || !partner || partner.status !== "active") {
        await supabase.auth.signOut();

        setAuthorized(false);
        setChecking(false);
        router.replace("/partner/login");
        return;
      }

      setAuthorized(true);
      setChecking(false);
    };

    checkPartner();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkPartner();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/partner/login");
  };

  if (pathname === "/partner/login") {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking partner access...
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-green-700">
          Zero Waste India
        </h1>

        <button
          onClick={handleLogout}
          className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          Logout
        </button>
      </header>

      <main className="mx-auto max-w-7xl p-6">
        {children}
      </main>
    </div>
  );
}
