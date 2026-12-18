// Supabase Edge Function: import-students
// Admin-only endpoint to bulk-import pre-registered college students into
// auth.users, public.profiles, and current-month public.allowances.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: callerProfile } = await adminClient
      .from("profiles")
      .select("role, active")
      .eq("id", user.id)
      .single();

    if (!callerProfile || callerProfile.role !== "admin" || !callerProfile.active) {
      return new Response(JSON.stringify({ error: "Only active admins can import students" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { students } = await req.json();
    if (!Array.isArray(students) || students.length === 0) {
      return new Response(JSON.stringify({ error: "No students provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Current Asia/Kolkata month start
    const istParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(new Date());
    const y = istParts.find((p) => p.type === "year")?.value;
    const m = istParts.find((p) => p.type === "month")?.value;
    const currentMonth = `${y}-${m}-01`;

    let imported = 0;
    const errors: string[] = [];

    for (const s of students) {
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: s.email,
        email_confirm: true,
        user_metadata: { full_name: s.full_name },
      });

      if (createErr || !created.user) {
        errors.push(`${s.email}: ${createErr?.message || "auth create failed"}`);
        continue;
      }

      const { error: profErr } = await adminClient.from("profiles").insert({
        id: created.user.id,
        role: "student",
        full_name: s.full_name,
        roll_no: s.roll_no,
        room: s.room,
        active: true,
      });

      if (profErr) {
        await adminClient.auth.admin.deleteUser(created.user.id);
        errors.push(`${s.roll_no}: ${profErr.message}`);
        continue;
      }

      const meals = ["breakfast", "lunch", "snacks", "dinner"];
      await adminClient.from("allowances").insert(
        meals.map((meal) => ({
          student_id: created.user.id,
          month: currentMonth,
          meal,
          remaining: 30,
        }))
      );

      imported += 1;
    }

    return new Response(JSON.stringify({ imported, errors }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
