
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Booking = {
  id: number;
  name: string | null;
  categories: string | null;
  items: string | null;
  pickup_date: string | null;
  status: string | null;
  created_at: string | null;
};

type PickupStatus =
  | "Pending"
  | "Confirmed"
  | "In Progress"
  | "Completed"
  | "Cancelled";

function formatStatus(status: string | null): PickupStatus {
  const value = (status || "pending")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");

  switch (value) {
    case "confirmed":
      return "Confirmed";
    case "in_progress":
      return "In Progress";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default:
      return "Pending";
  }
}

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  const date = new Date(
    value.includes("T") ? value : `${value}T00:00:00`
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const statusStyles: Record<PickupStatus, string> = {
  Pending: "bg-amber-50 text-amber-700",
  Confirmed: "bg-sky-50 text-sky-700",
  "In Progress": "bg-violet-50 text-violet-700",
  Completed: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-700",
};

export default function AdminDashboard() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDashboardData() {
    setLoading(true);
    setError("");

    const { data, error: fetchError, count } = await supabase
      .from("bookings")
      .select("id, name, categories, items, pickup_date, status, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    setBookings((data || []) as Booking[]);
    setTotal(count ?? data?.length ?? 0);
    setLoading(false);
  }

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const pending = bookings.filter(
    (booking) => formatStatus(booking.status) === "Pending"
  ).length;

  const confirmed = bookings.filter(
    (booking) => formatStatus(booking.status) === "Confirmed"
  ).length;

  const inProgress = bookings.filter(
    (booking) => formatStatus(booking.status) === "In Progress"
  ).length;

  const completed = bookings.filter(
    (booking) => formatStatus(booking.status) === "Completed"
  ).length;

  const cancelled = bookings.filter(
    (booking) => formatStatus(booking.status) === "Cancelled"
  ).length;

  const stats = [
    {
      title: "Total Pickups",
      value: total,
      note: "Total customer bookings",
      icon: "🚚",
    },
    {
      title: "Pending",
      value: pending,
      note: "Awaiting action",
      icon: "⏳",
    },
    {
      title: "Confirmed",
      value: confirmed,
      note: "Confirmed pickup requests",
      icon: "✓",
    },
    {
      title: "In Progress",
      value: inProgress,
      note: "Pickup requests in progress",
      icon: "📦",
    },
    {
      title: "Completed",
      value: completed,
      note: "Successfully completed",
      icon: "✓",
    },
    {
      title: "Cancelled",
      value: cancelled,
      note: "Cancelled requests",
      icon: "✕",
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B35]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back! Here&apos;s your business overview.
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Dashboard Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-lg text-teal-700">
                {stat.icon}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-bold text-[#172B35]">
              {loading
                ? "..."
                : stat.value.toString().padStart(2, "0")}
            </h2>

            <p className="mt-2 text-xs font-medium text-teal-700">
              {stat.note}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Pickup Requests */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#172B35]">
              Recent Pickup Requests
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Latest customer bookings and their status.
            </p>
          </div>

          <Link
            href="/admin/pickups"
            className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800"
          >
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Request ID</th>
                <th className="px-5 py-4 font-semibold">Customer</th>
                <th className="px-5 py-4 font-semibold">Material</th>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    Loading bookings...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    No pickup requests found.
                  </td>
                </tr>
              ) : (
                bookings.slice(0, 5).map((booking) => {
                  const status = formatStatus(booking.status);

                  const material = [
                    booking.categories,
                    booking.items,
                  ]
                    .filter(Boolean)
                    .join(", ");

                  return (
                    <tr
                      key={booking.id}
                      className="transition hover:bg-teal-50/40"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-teal-700">
                        #ZW{String(booking.id).padStart(3, "0")}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-[#172B35]">
                        {booking.name || "Not provided"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {material || "Not specified"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDate(booking.pickup_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
