
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type PickupStatus =
  | "Pending"
  | "Confirmed"
  | "In Progress"
  | "Completed"
  | "Cancelled";

type PartnerRow = {
  id: number;
  name: string;
  user_id: string | null;
};

type BookingRow = {
  id: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  categories: string[] | null;
  items: string | null;
  weight: string | null;
  pickup_date: string | null;
  status: string | null;
  created_at: string | null;
  assigned_partner_id: number | null;
};

type StatusHistoryRow = {
  id?: number;
  booking_id: number;
  old_status: string | null;
  new_status: string;
  changed_by: string | null;
  changed_at: string;
};

type Pickup = {
  dbId: number;
  id: string;
  customer: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  material: string;
  weight: string;
  partner: string;
  date: string;
  status: PickupStatus;
};

const statusStyles: Record<PickupStatus, string> = {
  Pending: "bg-amber-50 text-amber-700",
  Confirmed: "bg-sky-50 text-sky-700",
  "In Progress": "bg-violet-50 text-violet-700",
  Completed: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-700",
};

function formatStatus(status: string | null): PickupStatus {
  switch ((status || "pending").toLowerCase()) {
    case "confirmed":
      return "Confirmed";
    case "in progress":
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

function formatDateTime(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapBooking(
  row: BookingRow,
  partnerName: string
): Pickup {
  const material = [
    ...(row.categories || []),
    row.items || "",
  ]
    .filter(Boolean)
    .join(", ");

  return {
    dbId: row.id,
    id: `ZW${String(row.id).padStart(3, "0")}`,
    customer: row.name || "Not provided",
    phone: row.phone || "Not provided",
    email: row.email || "Not provided",
    city: row.city || "Not provided",
    address: row.address || "Not provided",
    material: material || "Not specified",
    weight: row.weight ? `${row.weight} kg` : "Not specified",
    partner: partnerName,
    date: formatDate(row.pickup_date),
    status: formatStatus(row.status),
  };
}

export default function PickupsPage() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedPickup, setSelectedPickup] = useState<Pickup | null>(null);
  const [history, setHistory] = useState<StatusHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  async function fetchPickups() {
    setLoading(true);
    setError("");

    try {
      const { data: partnerData, error: partnerError } = await supabase
        .from("partners")
        .select("id, name, user_id")
        .eq("status", "active")
        .order("id", { ascending: true });

      if (partnerError) {
        throw new Error(`Partner loading failed: ${partnerError.message}`);
      }

      const activePartners = (partnerData || []) as PartnerRow[];
      setPartners(activePartners);

      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: true });

      if (bookingError) {
        throw new Error(`Booking loading failed: ${bookingError.message}`);
      }

      const bookings = (bookingData || []) as BookingRow[];

      // Keep existing automatic round-robin assignment.
      if (activePartners.length === 0) {
        for (const booking of bookings) {
          if (booking.assigned_partner_id !== null) {
            const { error: updateError } = await supabase
              .from("bookings")
              .update({ assigned_partner_id: null })
              .eq("id", booking.id);

            if (updateError) throw new Error(updateError.message);
          }
        }

        setPickups(
          bookings.map((booking) => mapBooking(booking, "Not assigned"))
        );
      } else {
        const updatedPickups: Pickup[] = [];

        for (let index = 0; index < bookings.length; index++) {
          const booking = bookings[index];
          const assignedPartner =
            activePartners[index % activePartners.length];

          if (booking.assigned_partner_id !== assignedPartner.id) {
            const { error: updateError } = await supabase
              .from("bookings")
              .update({ assigned_partner_id: assignedPartner.id })
              .eq("id", booking.id);

            if (updateError) {
              throw new Error(
                `Assignment failed for booking ${booking.id}: ${updateError.message}`
              );
            }
          }

          updatedPickups.push(
            mapBooking(booking, assignedPartner.name)
          );
        }

        setPickups(updatedPickups);
      }
    } catch (err) {
      console.error("Fetch pickups error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading pickup requests."
      );
    } finally {
      setLoading(false);
    }
  }

  async function fetchStatusHistory(bookingId: number) {
    const { data, error: historyError } = await supabase
      .from("booking_status_history")
      .select("*")
      .eq("booking_id", bookingId)
      .order("changed_at", { ascending: false });

    if (historyError) {
      console.error("Status history error:", historyError.message);
      setHistory([]);
      return;
    }

    setHistory((data || []) as StatusHistoryRow[]);
  }

  function getChangedByName(changedBy: string | null) {
    if (!changedBy) return "Unknown";

    const matchingPartner = partners.find(
      (partner) => partner.user_id === changedBy
    );

    if (matchingPartner) {
      return matchingPartner.name;
    }

    // A UUID not matching a partner is treated as an admin.
    // Existing text labels are preserved where possible.
    if (changedBy.toLowerCase() === "admin") return "Admin";

    const looksLikeUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        changedBy
      );

    return looksLikeUuid ? "Admin" : changedBy;
  }

  useEffect(() => {
    fetchPickups();
  }, []);

  const counts = {
    total: pickups.length,
    pending: pickups.filter((p) => p.status === "Pending").length,
    confirmed: pickups.filter((p) => p.status === "Confirmed").length,
    progress: pickups.filter((p) => p.status === "In Progress").length,
    completed: pickups.filter((p) => p.status === "Completed").length,
    cancelled: pickups.filter((p) => p.status === "Cancelled").length,
  };

  const filteredPickups = pickups.filter((pickup) => {
    const matchesSearch =
      `${pickup.id} ${pickup.customer} ${pickup.phone} ${pickup.city} ${pickup.partner}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || pickup.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  async function updateStatus(id: number, status: PickupStatus) {
    if (!selectedPickup || updating) return;

    setUpdating(true);
    setError("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("Please log in again to update the status.");
      }

      const { data: updatedBooking, error: updateError } = await supabase
        .from("bookings")
        .update({
          status: status.toLowerCase(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("id, status")
        .single();

      if (updateError) {
        throw new Error(updateError.message);
      }

      const savedStatus = formatStatus(updatedBooking.status);

      setPickups((current) =>
        current.map((pickup) =>
          pickup.dbId === id
            ? { ...pickup, status: savedStatus }
            : pickup
        )
      );

      setSelectedPickup((current) =>
        current?.dbId === id
          ? { ...current, status: savedStatus }
          : current
      );

      // History is inserted by the database trigger.
      await fetchStatusHistory(id);
    } catch (err) {
      console.error("Status update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update pickup status."
      );
    } finally {
      setUpdating(false);
    }
  }

  async function openPickup(pickup: Pickup) {
    setSelectedPickup(pickup);
    setHistory([]);
    await fetchStatusHistory(pickup.dbId);
  }

  const summaryCards = [
    { title: "Total Requests", value: counts.total, icon: "📋" },
    { title: "Pending", value: counts.pending, icon: "⏳" },
    { title: "Confirmed", value: counts.confirmed, icon: "✓" },
    { title: "In Progress", value: counts.progress, icon: "🚚" },
    { title: "Completed", value: counts.completed, icon: "✓" },
    { title: "Cancelled", value: counts.cancelled, icon: "✕" },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#172B35]">
            Pickup Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customer bookings and track pickup activities.
          </p>
        </div>

        <button
          onClick={fetchPickups}
          disabled={loading}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-lg text-teal-700">
                {card.icon}
              </span>
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#172B35]">
              {card.value.toString().padStart(2, "0")}
            </h2>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#172B35]">
              All Pickup Requests
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View customer bookings and track status updates.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              placeholder="Search ID, customer, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-teal-600 sm:w-64"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-teal-600"
            >
              <option value="All">All Status</option>
              {(
                [
                  "Pending",
                  "Confirmed",
                  "In Progress",
                  "Completed",
                  "Cancelled",
                ] as PickupStatus[]
              ).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Request ID</th>
                <th className="px-5 py-4 font-semibold">Customer</th>
                <th className="px-5 py-4 font-semibold">Material</th>
                <th className="px-5 py-4 font-semibold">Partner</th>
                <th className="px-5 py-4 font-semibold">Pickup Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    Loading bookings...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredPickups.map((pickup) => (
                    <tr
                      key={pickup.dbId}
                      className="transition hover:bg-teal-50/30"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-teal-700">
                        #{pickup.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-[#172B35]">
                          {pickup.customer}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {pickup.phone}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {pickup.material}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {pickup.partner}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {pickup.date}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[pickup.status]}`}
                        >
                          {pickup.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openPickup(pickup)}
                          className="text-sm font-semibold text-teal-700 hover:text-teal-900"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredPickups.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                        No pickup requests found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-400">
            Showing {filteredPickups.length} of {pickups.length} requests
          </p>
        </div>
      </section>

      {selectedPickup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B35]/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#172B35]">
                  Pickup Details
                </h2>
                <p className="mt-1 text-sm text-teal-700">
                  #{selectedPickup.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedPickup(null)}
                className="text-2xl text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2">
              {[
                ["Customer", selectedPickup.customer],
                ["Phone", selectedPickup.phone],
                ["Email", selectedPickup.email],
                ["City", selectedPickup.city],
                ["Material / Items", selectedPickup.material],
                ["Estimated Weight", selectedPickup.weight],
                ["Assigned Partner", selectedPickup.partner],
                ["Pickup Date", selectedPickup.date],
                ["Address", selectedPickup.address],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-[#172B35]">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-5">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Update Request Status
              </label>

              <select
                value={selectedPickup.status}
                disabled={updating}
                onChange={(e) =>
                  updateStatus(
                    selectedPickup.dbId,
                    e.target.value as PickupStatus
                  )
                }
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600 disabled:opacity-50"
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              {updating && (
                <p className="mt-2 text-xs text-slate-500">
                  Saving status...
                </p>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="mb-4 text-sm font-semibold text-[#172B35]">
                Status Update History
              </h3>

              {history.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No status history available yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {history.map((item, index) => (
                    <div
                      key={`${item.booking_id}-${item.changed_at}-${index}`}
                      className="rounded-lg bg-slate-50 p-3"
                    >
                      <p className="text-sm font-medium text-[#172B35]">
                        {item.old_status
                          ? formatStatus(item.old_status)
                          : "New"}{" "}
                        → {formatStatus(item.new_status)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Changed by:{" "}
                        <span className="font-semibold text-[#172B35]">
                          {getChangedByName(item.changed_by)}
                        </span>
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {formatDateTime(item.changed_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedPickup(null)}
                className="rounded-lg bg-[#172B35] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#263F4B]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
