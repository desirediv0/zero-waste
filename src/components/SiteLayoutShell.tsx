
"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

export default function SiteLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isPrivateArea =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/partner");

  if (isPrivateArea) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />

      <main>{children}</main>

      <Footer />

      <WhatsAppButton />
    </>
  );
}
