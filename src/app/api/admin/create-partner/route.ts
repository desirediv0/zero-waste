
import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let createdUserId: string | null = null;
  let supabaseAdmin: SupabaseClient | null = null;

  try {
    // Supabase server configuration
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Supabase server configuration is missing." },
        { status: 500 }
      );
    }

    // Create server-side Supabase client
    supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Verify admin session
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7);

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid admin session." },
        { status: 401 }
      );
    }

    // Check whether the logged-in user is an authorised admin
    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      console.error("Admin lookup failed:", adminError);

      return NextResponse.json(
        { error: `Admin verification failed: ${adminError.message}` },
        { status: 500 }
      );
    }

    if (!admin) {
      return NextResponse.json(
        { error: "You are not authorised to create partners." },
        { status: 403 }
      );
    }

    // Read partner details
    const body = await request.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const location = String(body.location || "").trim();

    if (!name || !email || !password || !phone || !location) {
      return NextResponse.json(
        { error: "Please fill in all partner details." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    // Create partner login account in Supabase Auth
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (authError || !authData.user) {
      return NextResponse.json(
        {
          error: authError?.message || "Could not create partner login.",
        },
        { status: 400 }
      );
    }

    // Store newly created Auth user ID
    createdUserId = authData.user.id;

    // Save partner details and link the Auth account
    const { error: partnerError } = await supabaseAdmin
      .from("partners")
      .insert({
        name,
        email,
        phone,
        location,
        status: "active",
        user_id: createdUserId,
      });

    if (partnerError) {
      console.error("Partner database insert failed:", partnerError);

      // Roll back Auth account if partner record cannot be saved
      const { error: rollbackError } =
        await supabaseAdmin.auth.admin.deleteUser(createdUserId);

      if (rollbackError) {
        console.error("Partner account rollback failed:", rollbackError);
      } else {
        createdUserId = null;
      }

      return NextResponse.json(
        {
          error: `Could not save partner details: ${partnerError.message}`,
        },
        { status: 400 }
      );
    }

    // Partner created successfully
    createdUserId = null;

    return NextResponse.json(
      {
        success: true,
        message: "Partner account created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create partner API error:", error);

    // Clean up Auth account if an unexpected error occurs
    if (createdUserId && supabaseAdmin) {
      const { error: cleanupError } =
        await supabaseAdmin.auth.admin.deleteUser(createdUserId);

      if (cleanupError) {
        console.error("Auth account cleanup failed:", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Server error while creating partner account." },
      { status: 500 }
    );
  }
}
