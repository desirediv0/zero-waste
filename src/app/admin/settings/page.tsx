
"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [profile, setProfile] = useState({
    name: "Administrator",
    email: "admin@zerowaste-india.com",
    phone: "",
  });

  const [business, setBusiness] = useState({
    name: "Zero Waste India",
    email: "zerowaste1302@gmail.com",
    phone: "",
    address: "",
  });

  const [notifications, setNotifications] = useState({
    newBookings: true,
    partnerAssignments: true,
    completedPickups: true,
    emailAlerts: true,
  });

  const [pickup, setPickup] = useState({
    workingDays: "Monday - Saturday",
    pickupHours: "09:00 AM - 06:00 PM",
    autoAssignment: true,
  });

  const [saved, setSaved] = useState(false);

  function handleSave() {
    // Temporary frontend preview only.
    // Database persistence will be implemented later.
    setSaved(true);
  }

  return (
    <div className="space-y-7">

      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#172B35]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your admin profile and business preferences.
        </p>
      </div>

      {/* Admin Profile */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-[#172B35]">
            Admin Profile
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your administrator account information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Admin Name
            </label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) =>
                setProfile({ ...profile, name: e.target.value })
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
              value={profile.email}
              onChange={(e) =>
                setProfile({ ...profile, email: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
              placeholder="Enter phone number"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>
        </div>
      </section>

      {/* Business Information */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-[#172B35]">
            Business Information
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your company contact information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business Name
            </label>
            <input
              type="text"
              value={business.name}
              onChange={(e) =>
                setBusiness({ ...business, name: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business Email
            </label>
            <input
              type="email"
              value={business.email}
              onChange={(e) =>
                setBusiness({ ...business, email: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business Phone
            </label>
            <input
              type="tel"
              value={business.phone}
              onChange={(e) =>
                setBusiness({ ...business, phone: e.target.value })
              }
              placeholder="Enter business phone"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business Address
            </label>
            <input
              type="text"
              value={business.address}
              onChange={(e) =>
                setBusiness({ ...business, address: e.target.value })
              }
              placeholder="Enter business address"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
            />
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-[#172B35]">
            Notification Preferences
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose which business notifications you want to receive.
          </p>
        </div>

        <div className="divide-y divide-slate-100 px-5">
          {[
            {
              key: "newBookings",
              title: "New Pickup Requests",
              description: "Receive alerts when customers submit new bookings.",
            },
            {
              key: "partnerAssignments",
              title: "Partner Assignments",
              description: "Receive alerts when bookings are assigned to partners.",
            },
            {
              key: "completedPickups",
              title: "Completed Pickups",
              description: "Receive alerts when pickup requests are completed.",
            },
            {
              key: "emailAlerts",
              title: "Email Notifications",
              description: "Receive business notifications through email.",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-4 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#172B35]">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>

              <input
                type="checkbox"
                checked={
                  notifications[item.key as keyof typeof notifications]
                }
                onChange={(e) =>
                  setNotifications({
                    ...notifications,
                    [item.key]: e.target.checked,
                  })
                }
                className="h-5 w-5 shrink-0 accent-teal-700"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Pickup Settings */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-[#172B35]">
            Pickup Settings
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Configure your pickup operating preferences.
          </p>
        </div>

        <div className="space-y-5 p-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Working Days
              </label>
              <select
                value={pickup.workingDays}
                onChange={(e) =>
                  setPickup({ ...pickup, workingDays: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
              >
                <option>Monday - Saturday</option>
                <option>Monday - Friday</option>
                <option>Monday - Sunday</option>
                <option>Saturday - Sunday</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Pickup Hours
              </label>
              
              <select
                value={pickup.pickupHours}
                onChange={(e) =>
                  setPickup({ ...pickup, pickupHours: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
              >
                <option>09:00 AM - 06:00 PM</option>
                <option>08:00 AM - 05:00 PM</option>
                <option>10:00 AM - 07:00 PM</option>
                <option>09:00 AM - 08:00 PM</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <div>
              <p className="text-sm font-semibold text-[#172B35]">
                Automatic Partner Assignment
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Automatically distribute new pickup requests among active partners.
              </p>
            </div>

            <input
              type="checkbox"
              checked={pickup.autoAssignment}
              onChange={(e) =>
                setPickup({ ...pickup, autoAssignment: e.target.checked })
              }
              className="h-5 w-5 shrink-0 accent-teal-700"
            />
          </div>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-slate-400">
          Review your settings before saving.
        </p>

        <button
          onClick={handleSave}
          className="rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Save Settings
        </button>
      </div>

      {saved && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          Settings updated in this preview. They are not yet saved permanently.
        </div>
      )}
    </div>
  );
}
