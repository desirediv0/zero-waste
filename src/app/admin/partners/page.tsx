
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Partner = {
  id: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  status: "Active" | "Inactive";
};

type PartnerForm = {
  name: string;
  email: string;
  phone: string;
  location: string;
  password: string;
};

const emptyForm: PartnerForm = {
  name: "",
  email: "",
  phone: "",
  location: "",
  password: "",
};

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [form, setForm] = useState<PartnerForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function fetchPartners() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("partners")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setPartners(
        (data || []).map((row) => ({
          ...row,
          status: row.status === "inactive" ? "Inactive" : "Active",
        }))
      );
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchPartners();
  }, []);

  const activeCount = partners.filter(
    (partner) => partner.status === "Active"
  ).length;

  const filteredPartners = partners.filter((partner) =>
    `${partner.name} ${partner.email} ${partner.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openAddModal() {
    setEditingPartner(null);
    setForm(emptyForm);
    setError("");
    setShowPassword(false);
    setShowModal(true);
  }

  function openEditModal(partner: Partner) {
    setEditingPartner(partner);
    setForm({
      name: partner.name,
      email: partner.email,
      phone: partner.phone,
      location: partner.location,
      password: "",
    });
    setError("");
    setShowPassword(false);
    setShowModal(true);
  }

  async function handleSave() {
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.location.trim()
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (!editingPartner && !form.password.trim()) {
      setError("Please enter a login password.");
      return;
    }

    if (!editingPartner && form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    setError("");

    const values = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      location: form.location.trim(),
    };

    try {
      if (editingPartner) {
        // Update existing partner details.
        const { error } = await supabase
          .from("partners")
          .update({
            name: values.name,
            phone: values.phone,
            location: values.location,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingPartner.id);

        if (error) {
          setError(error.message);
          setSaving(false);
          return;
        }
      } else {
        // Get the current admin session.
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.access_token) {
          setError("Admin session expired. Please log in again.");
          setSaving(false);
          return;
        }

        // Create partner login and partner record through secure API.
        const response = await fetch("/api/admin/create-partner", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            ...values,
            password: form.password,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          setError(result.error || "Could not create partner.");
          setSaving(false);
          return;
        }
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingPartner(null);
      setShowPassword(false);

      await fetchPartners();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(partner: Partner) {
    setError("");

    const newStatus =
      partner.status === "Active" ? "inactive" : "active";

    const { error } = await supabase
      .from("partners")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", partner.id);

    if (error) {
      setError(error.message);
      return;
    }

    await fetchPartners();
  }

  async function deletePartner(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this partner?"
    );

    if (!confirmed) return;

    setError("");

    const { error } = await supabase
      .from("partners")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    await fetchPartners();
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B35]">Partners</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your recycling partners and their information.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          + Add New Partner
        </button>
      </div>

      {error && !showModal && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Partners</p>
          <h2 className="mt-3 text-2xl font-bold text-[#172B35]">
            {partners.length.toString().padStart(2, "0")}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Partners</p>
          <h2 className="mt-3 text-2xl font-bold text-teal-700">
            {activeCount.toString().padStart(2, "0")}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Inactive Partners</p>
          <h2 className="mt-3 text-2xl font-bold text-slate-500">
            {(partners.length - activeCount).toString().padStart(2, "0")}
          </h2>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#172B35]">
              All Partners
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View and manage your registered partners.
            </p>
          </div>

          <input
            type="search"
            placeholder="Search partners..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-teal-600 sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Partner</th>
                <th className="px-5 py-4 font-semibold">Contact</th>
                <th className="px-5 py-4 font-semibold">Location</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Loading partners...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredPartners.map((partner) => (
                    <tr key={partner.id} className="hover:bg-teal-50/30">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-800">
                            {partner.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-[#172B35]">
                              {partner.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Partner ID: #
                              {partner.id.toString().padStart(3, "0")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-gray-700">{partner.phone}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {partner.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {partner.location}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            partner.status === "Active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {partner.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => openEditModal(partner)}
                            className="text-sm font-medium text-teal-700 hover:text-teal-900"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => toggleStatus(partner)}
                            className="text-sm font-medium text-slate-500 hover:text-[#172B35]"
                          >
                            {partner.status === "Active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          <button
                            onClick={() => deletePartner(partner.id)}
                            className="text-sm font-medium text-red-600 hover:text-red-800"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredPartners.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                        No partners found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B35]/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#172B35]">
                {editingPartner ? "Edit Partner" : "Add New Partner"}
              </h2>

              <button
                onClick={() => {
                  setShowModal(false);
                  setError("");
                }}
                disabled={saving}
                className="text-2xl text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Partner Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  placeholder="Enter partner name"
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  disabled={!!editingPartner}
                  placeholder="Enter login email address"
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100 disabled:text-slate-500"
                />
                {editingPartner && (
                  <p className="mt-1 text-xs text-slate-400">
                    Login email cannot be changed here.
                  </p>
                )}
              </div>

              {!editingPartner && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Login Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      placeholder="Enter password (minimum 8 characters)"
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-4 py-3 pr-20 text-sm outline-none focus:border-teal-600"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-teal-700"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    The partner will use this email and password to log in.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  placeholder="Enter phone number"
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  placeholder="Enter city or location"
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                />
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="mt-7 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setError("");
                }}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingPartner
                    ? "Save Changes"
                    : "Create Partner Login"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
