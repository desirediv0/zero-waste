
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Booking = {
  id: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  pincode: string | null;
  pickup_date: string | null;
  time_slot: string | null;
  vehicle: string | null;
  weight: string | number | null;
  categories: string[] | null;
  items: string[] | string | null;
  message: string | null;
  status: string | null;
};

type History = {
  id: number;
  booking_id: number;
  old_status: string | null;
  new_status: string;
  changed_by: string | null;
  changed_at: string;
};

type Partner = {
  id: number;
  name: string;
};

const STATUSES = ["Confirmed", "In Progress", "Completed"];

function displayStatus(status: string | null) {
  const value = (status || "pending").toLowerCase();
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusStyle(status: string | null) {
  switch (displayStatus(status)) {
    case "Confirmed":
      return "bg-blue-50 text-blue-700 border border-blue-100";
    case "In Progress":
      return "bg-orange-50 text-orange-700 border border-orange-100";
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border border-emerald-100";
    case "Cancelled":
      return "bg-red-50 text-red-700 border border-red-100";
    default:
      return "bg-amber-50 text-amber-700 border border-amber-100";
  }
}

function formatDate(value: string | null) {
  if (!value) return "Not provided";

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

function formatDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-slate-800">
        {value || "Not provided"}
      </p>
    </div>
  );
}

export default function PartnerPickupsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please log in again.");
      }

      setUserId(authData.user.id);

      const { data: partnerData, error: partnerError } =
        await supabase
          .from("partners")
          .select("id, name")
          .eq("user_id", authData.user.id)
          .eq("status", "active")
          .single();

      if (partnerError || !partnerData) {
        throw new Error("Active partner account not found.");
      }

      setPartner(partnerData);

      const { data: bookingData, error: bookingError } =
        await supabase
          .from("bookings")
          .select("*")
          .eq("assigned_partner_id", partnerData.id)
          .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;

      const rows = (bookingData || []) as Booking[];
      setBookings(rows);

      if (rows.length > 0) {
        const { data: historyData, error: historyError } =
          await supabase
            .from("booking_status_history")
            .select("*")
            .in("booking_id", rows.map((booking) => booking.id))
            .order("changed_at", { ascending: false });

        if (historyError) throw historyError;

        setHistory((historyData || []) as History[]);
      } else {
        setHistory([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load pickup requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  async function updateStatus(bookingId: number, newStatus: string) {
    if (!STATUSES.includes(newStatus)) return;

    setUpdatingId(bookingId);
    setError("");
    setSuccess("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user || !partner) {
        throw new Error("Your partner session has expired.");
      }

      const { data: updatedRows, error: updateError } =
        await supabase
          .from("bookings")
          .update({
            status: newStatus.toLowerCase(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", bookingId)
          .eq("assigned_partner_id", partner.id)
          .select("id, status");

      if (updateError) throw updateError;

      if (!updatedRows || updatedRows.length === 0) {
        throw new Error(
          "Status was not updated. Please check your permissions."
        );
      }

      setSuccess("Pickup status updated successfully.");
      await fetchBookings();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update pickup status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function changedBy(user: string | null) {
    if (!user) return "Admin";
    return user === userId ? "You" : "Admin";
  }

  const count = (status: string) =>
    bookings.filter(
      (booking) => displayStatus(booking.status) === status
    ).length;

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-sm font-medium text-slate-500">
          Loading your pickup requests...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172B35]">
            My Pickup Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome, {partner?.name || "Partner"}. Manage your assigned pickups.
          </p>
        </div>

        <button
          onClick={fetchBookings}
          disabled={loading || updatingId !== null}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#172B35] shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
        >
          <span>↻</span>
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Pickups",
            value: bookings.length,
            color: "text-[#172B35]",
            accent: "border-l-[#172B35]",
          },
          {
            label: "In Progress",
            value: count("In Progress"),
            color: "text-orange-700",
            accent: "border-l-orange-500",
          },
          {
            label: "Completed",
            value: count("Completed"),
            color: "text-emerald-700",
            accent: "border-l-emerald-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className={`rounded-xl border border-slate-200 border-l-4 ${item.accent} bg-white p-5 shadow-sm`}
          >
            <p className="text-sm font-medium text-slate-500">
              {item.label}
            </p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value.toString().padStart(2, "0")}
            </p>
          </div>
        ))}
      </div>

      {/* Pickup List */}
      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
            📋
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#172B35]">
            No pickup requests assigned
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            New pickup requests assigned to you will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const bookingHistory = history.filter(
              (item) => item.booking_id === booking.id
            );

            const currentStatus = displayStatus(booking.status);

            return (
              <section
                key={booking.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F3F5F7] px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Pickup Request
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#172B35]">
                      {booking.name || "Customer"}
                    </h2>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                      booking.status
                    )}`}
                  >
                    {currentStatus}
                  </span>
                </div>

                <div className="space-y-6 p-5 sm:p-6">
                  {/* Customer Information */}
                  <div>
                    <h3 className="mb-4 text-sm font-semibold text-[#172B35]">
                      Customer Information
                    </h3>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Phone
                        </p>
                        {booking.phone ? (
                          <a
                            href={`tel:${booking.phone}`}
                            className="mt-1 inline-block text-sm font-semibold text-[#315A78] hover:underline"
                          >
                            {booking.phone}
                          </a>
                        ) : (
                          <p className="mt-1 text-sm text-slate-500">
                            Not provided
                          </p>
                        )}
                      </div>

                      <InfoItem label="Email" value={booking.email} />
                      <InfoItem label="City" value={booking.city} />
                    </div>
                  </div>

                  <div className="border-t border-slate-100" />

                  {/* Pickup Information */}
                  <div>
                    <h3 className="mb-4 text-sm font-semibold text-[#172B35]">
                      Pickup Information
                    </h3>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <InfoItem
                        label="Pickup Date"
                        value={formatDate(booking.pickup_date)}
                      />
                      <InfoItem label="Time Slot" value={booking.time_slot} />
                      <InfoItem label="Vehicle" value={booking.vehicle} />
                      <InfoItem label="Estimated Weight" value={booking.weight} />
                      <InfoItem
                        label="Categories"
                        value={booking.categories?.join(", ")}
                      />
                      <InfoItem
                        label="Items"
                        value={
                          Array.isArray(booking.items)
                            ? booking.items.join(", ")
                            : booking.items
                        }
                      />

                      <div className="sm:col-span-2 lg:col-span-3">
                        <InfoItem
                          label="Pickup Address"
                          value={
                            [booking.address, booking.city, booking.pincode]
                              .filter(Boolean)
                              .join(", ") || "Not provided"
                          }
                        />
                      </div>

                      {booking.message && (
                        <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-slate-200 bg-[#F7F8FA] p-4">
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Customer Message
                          </p>
                          <p className="mt-2 text-sm text-slate-700">
                            {booking.message}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Update */}
                  <div className="rounded-lg border border-orange-100 bg-[#FFF9F2] p-4">
                    <label className="mb-2 block text-sm font-semibold text-[#172B35]">
                      Update Pickup Status
                    </label>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <select
                        value={currentStatus}
                        disabled={updatingId === booking.id}
                        onChange={(e) =>
                          updateStatus(booking.id, e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-50 sm:max-w-xs"
                      >
                        <option value={currentStatus}>{currentStatus}</option>
                        {STATUSES.filter(
                          (status) => status !== currentStatus
                        ).map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      {updatingId === booking.id && (
                        <span className="text-xs text-slate-500">
                          Saving changes...
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Status History */}
                  <div>
                    <h3 className="mb-4 text-sm font-semibold text-[#172B35]">
                      Status History
                    </h3>

                    {bookingHistory.length === 0 ? (
                      <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No status changes recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {bookingHistory.map((item) => (
                          <div
                            key={item.id}
                            className="flex gap-3 rounded-lg border border-slate-200 bg-white p-4"
                          >
                            <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500" />

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800">
                                {item.old_status
                                  ? displayStatus(item.old_status)
                                  : "New"}{" "}
                                <span className="text-slate-400">→</span>{" "}
                                {displayStatus(item.new_status)}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Changed by:{" "}
                                <span className="font-semibold text-[#172B35]">
                                  {changedBy(item.changed_by)}
                                </span>
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {formatDateTime(item.changed_at)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
