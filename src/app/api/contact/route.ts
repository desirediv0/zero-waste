
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { supabase } from "@/lib/supabase";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return "";

  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }

  return String(value);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      name,
      phone,
      email,
      city,
      address,
      pincode,
      vehicle,
      date,
      timeSlot,
      weight,
      categories,
      items,
      message,
    } = body;

    const bookingName = toText(name).trim();
    const bookingPhone = toText(phone).trim();
    const bookingCity = toText(city).trim();
    const bookingEmail = toText(email).trim();

    if (!bookingName || !bookingPhone || !bookingCity) {
      return NextResponse.json(
        { error: "Name, phone and city are required." },
        { status: 400 }
      );
    }

    const categoryList = Array.isArray(categories)
      ? categories.map(String)
      : categories
        ? [String(categories)]
        : null;

    const bookingItems = toText(items);
    const bookingMessage = toText(message);

    // 1. Save booking and automatically assign the least-loaded partner.
    const { data: bookingId, error: databaseError } = await supabase.rpc(
      "create_booking_with_partner",
      {
        p_name: bookingName,
        p_phone: bookingPhone,
        p_email: bookingEmail || null,
        p_city: bookingCity,
        p_address: toText(address).trim() || null,
        p_pincode: toText(pincode).trim() || null,
        p_vehicle: toText(vehicle).trim() || null,
        p_pickup_date: toText(date).trim() || null,
        p_time_slot: toText(timeSlot).trim() || null,
        p_weight: toText(weight).trim() || null,
        p_categories: categoryList,
        p_items: bookingItems || null,
        p_message: bookingMessage || null,
      }
    );

    if (databaseError) {
      console.error("Supabase booking error:", databaseError);

      return NextResponse.json(
        {
          success: false,
          error: "Could not save your booking. Please try again.",
        },
        { status: 500 }
      );
    }

    // 2. Prepare email notification.

    const isDetailedForm = !!(vehicle || date || categories);

    const row = (
      label: string,
      value: string,
      highlight = false
    ) =>
      value
        ? `<tr>
            <td style="padding:10px 0;border-bottom:1px solid #f0fdf4;width:38%;vertical-align:top;">
              <span style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;">
                ${escapeHtml(label)}
              </span>
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #f0fdf4;vertical-align:top;">
              <span style="font-size:14px;color:${highlight ? "#1a7c4f" : "#111827"};font-weight:${highlight ? "700" : "500"};">
                ${escapeHtml(value)}
              </span>
            </td>
          </tr>`
        : "";

    const emailHtml = `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;background:#f8fffe;border-radius:16px;overflow:hidden;">

        <div style="background:linear-gradient(135deg,#111827 0%,#1a7c4f 100%);padding:32px;text-align:center;">
          <div style="font-size:36px;margin-bottom:8px;">📦</div>
          <h1 style="color:white;margin:0;font-size:22px;font-weight:800;letter-spacing:-0.5px;">
            New Pickup Request
          </h1>
          <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">
            ZeroWaste india – Booking Portal
          </p>
        </div>

        <div style="background:white;padding:32px;">
          <table style="width:100%;border-collapse:collapse;">
            ${row("Booking ID", bookingId ? `#ZW${String(bookingId).padStart(3, "0")}` : "Saved")}
            ${row("👤 Name", bookingName)}
            ${row("📞 Phone", bookingPhone)}
            ${row("📧 Email", bookingEmail || "Not provided")}
            ${row("📍 City", bookingCity)}
            ${address ? row("🏠 Address", `${toText(address)}${pincode ? ` – ${toText(pincode)}` : ""}`) : ""}
            ${vehicle ? row("🚛 Vehicle", toText(vehicle), true) : ""}
            ${date ? row("📅 Date", toText(date)) : ""}
            ${timeSlot ? row("🕐 Time Slot", toText(timeSlot), true) : ""}
            ${weight ? row("⚖️ Weight", toText(weight)) : ""}
            ${categories ? row("🗂️ Categories", toText(categories), true) : ""}
            ${items ? row("📦 Items", bookingItems, true) : ""}

            ${message ? `
              <tr>
                <td colspan="2" style="padding:14px 0 0;">
                  <span style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:700;display:block;margin-bottom:6px;">
                    💬 Additional Details
                  </span>
                  <p style="font-size:14px;color:#374151;margin:0;line-height:1.7;background:#f9fafb;padding:12px;border-radius:8px;">
                    ${escapeHtml(bookingMessage)}
                  </p>
                </td>
              </tr>` : ""}
          </table>
        </div>

        ${isDetailedForm ? `
          <div style="background:#f0fdf4;padding:16px 32px;border-top:1px solid #e5e7eb;">
            <p style="font-size:12px;color:#1a7c4f;font-weight:700;margin:0;">
              ✅ Detailed Pickup Form · ${escapeHtml(toText(date) || "Date TBD")} · ${escapeHtml(toText(timeSlot) || "Slot TBD")}
            </p>
          </div>` : ""}

        <div style="background:#f9fafb;padding:18px 32px;text-align:center;border-top:1px solid #e5e7eb;">
          <p style="font-size:12px;color:#9ca3af;margin:0;">
            ZeroWaste india · New Delhi, India · zerowaste1302@gmail.com · +91 92660 57770
          </p>
        </div>

      </div>
    `;

    const subject = isDetailedForm
      ? `📦 Pickup Scheduled – ${bookingName} · ${toText(date) || "TBD"} · ${bookingCity}`
      : `📦 New Pickup Request – ${bookingName} (${bookingCity})`;

    // 3. Send email after booking is saved.
    // Email failure will not lose the booking.

    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp-relay.brevo.com",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });

      await transporter.sendMail({
        from: `"ZeroWaste india Bookings" <${process.env.FROM_EMAIL}>`,
        to: process.env.ADMIN_EMAIL || "zerowaste1302@gmail.com",
        subject,
        html: emailHtml,
        replyTo: bookingEmail || undefined,
      });

      return NextResponse.json({
        success: true,
        bookingId,
        emailSent: true,
        message: "Your pickup request has been submitted successfully.",
      });
    } catch (emailError) {
      console.error("Booking saved, but email failed:", emailError);

      return NextResponse.json({
        success: true,
        bookingId,
        emailSent: false,
        message:
          "Your booking was saved, but the email notification could not be sent.",
      });
    }
  } catch (error) {
    console.error("Contact API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
