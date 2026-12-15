
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Item = {
  id: number;
  name: string;
  price: number;
  unit: string;
  category: string;
  emoji: string;
  is_active: boolean;
};

const categories = [
  "All",
  "IT E-Waste",
  "Large Appliances",
  "Normal Recyclables",
  "Vehicle Scrap",
  "Small Appliances",
];

const categoryMeta: Record<string, { emoji: string; color: string; bg: string; border: string }> = {
  "IT E-Waste": { emoji: "💻", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  "Large Appliances": { emoji: "❄️", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
  "Normal Recyclables": { emoji: "♻️", color: "text-green-700", bg: "bg-green-50", border: "border-green-200" },
  "Vehicle Scrap": { emoji: "🚗", color: "text-purple-700", bg: "bg-purple-50", border: "border-purple-200" },
  "Small Appliances": { emoji: "🔌", color: "text-teal-700", bg: "bg-teal-50", border: "border-teal-200" },
};

const highlights = [
  { label: "Copper", emoji: "🔶", trend: "▲ 2.1%" },
  { label: "Laptop", emoji: "💻", trend: "▲ 1.8%" },
  { label: "Split AC (1.5 Ton)", emoji: "❄️", trend: "─ Stable" },
  { label: "Brass", emoji: "🔩", trend: "▲ 1.4%" },
];

export default function ScrapRatesPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState("All");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadItems() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("scrap_rates")
      .select("id, name, price, unit, category, emoji, is_active")
      .order("id", { ascending: true });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setItems((data || []) as Item[]);
    setLoading(false);
  }

  useEffect(() => {
    loadItems();
  }, []);

  const filtered = items.filter((item) => {
    const matchCategory = active === "All" || item.category === active;
    const matchSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());

    return matchCategory && matchSearch;
  });

  const counts = categories.reduce((acc, category) => {
    acc[category] =
      category === "All"
        ? items.length
        : items.filter((item) => item.category === category).length;
    return acc;
  }, {} as Record<string, number>);

  function startEditing(item: Item) {
    setEditingId(item.id);
    setEditPrice(String(item.price));
    setError("");
    setSuccess("");
  }

  async function savePrice(id: number) {
    const value = Number(editPrice);

    if (!editPrice.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Please enter a valid price.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("scrap_rates")
      .update({ price: value })
      .eq("id", id);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, price: value } : item
      )
    );

    setEditingId(null);
    setEditPrice("");
    setSuccess("Price updated successfully.");
    setSaving(false);
  }

  const formatPrice = (price: number) =>
    `₹${Number(price).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B35]">Scrap Rates</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage material prices and recycling rates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadItems}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
            Total Materials: <strong>{items.length}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {highlights.map((highlight) => {
          const item = items.find((rate) => rate.name === highlight.label);

          return (
            <div key={highlight.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{highlight.emoji}</span>
                <span className="text-xs font-semibold text-teal-700">{highlight.trend}</span>
              </div>
              <p className="mt-4 text-sm text-slate-500">{highlight.label}</p>
              <h2 className="mt-1 text-xl font-bold text-[#172B35]">
                {item ? `${formatPrice(item.price)}/${item.unit === "per kg" ? "kg" : "unit"}` : "Not available"}
              </h2>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {categories.filter((category) => category !== "All").map((category) => (
          <button
            key={category}
            onClick={() => setActive(category)}
            className={`rounded-xl border p-4 text-left transition ${
              active === category
                ? "border-teal-600 bg-teal-50"
                : "border-slate-200 bg-white hover:border-teal-300"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xl">{categoryMeta[category].emoji}</span>
              <span className="text-lg font-bold text-[#172B35]">{counts[category]}</span>
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-600">{category}</p>
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#172B35]">All Materials</h2>
            <p className="mt-1 text-sm text-slate-500">Manage your existing material prices.</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search material..."
              className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-teal-600 sm:w-64"
            />

            <select
              value={active}
              onChange={(e) => setActive(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-teal-600"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === "All" ? "All Categories" : category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Material</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Price</th>
                <th className="px-5 py-4">Unit</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-slate-500">Loading scrap rates...</td></tr>
              ) : filtered.map((item) => {
                const meta = categoryMeta[item.category];
                const isEditing = editingId === item.id;

                return (
                  <tr key={item.id} className="transition hover:bg-teal-50/30">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-xl">{item.emoji}</span>
                        <span className="font-semibold text-[#172B35]">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${meta?.bg || ""} ${meta?.color || ""} ${meta?.border || ""}`}>
                        {item.category}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <span className="text-slate-500">₹</span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            autoFocus
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") savePrice(item.id);
                              if (e.key === "Escape") {
                                setEditingId(null);
                                setEditPrice("");
                              }
                            }}
                            className="w-28 rounded-lg border border-teal-500 px-2 py-1.5 text-sm outline-none"
                          />
                        </div>
                      ) : (
                        <span className="font-bold text-[#172B35]">{formatPrice(item.price)}</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-500">{item.unit}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-3">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => savePrice(item.id)}
                              disabled={saving}
                              className="text-sm font-semibold text-teal-700 disabled:opacity-50"
                            >
                              {saving ? "Saving..." : "Save"}
                            </button>
                            <button
                              onClick={() => {
                                setEditingId(null);
                                setEditPrice("");
                              }}
                              disabled={saving}
                              className="text-sm text-slate-500"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => startEditing(item)}
                            className="text-sm font-semibold text-teal-700 hover:text-teal-900"
                          >
                            Edit Price
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && filtered.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-slate-500">No materials found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-400">
            Showing {filtered.length} of {items.length} materials
          </p>
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        Zero Waste India · Scrap Rates Management
      </p>
    </div>
  );
}
