import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const allowedOrigins = new Set([
  "https://recode-1-0.vercel.app",
]);

function headers(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://recode-1-0.vercel.app",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = headers(origin);
  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) return new Response("Forbidden", { status: 403, headers: cors });
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") {
    return Response.json({ success: false, error: "Method not allowed." }, { status: 405, headers: cors });
  }
  if (!origin || !allowedOrigins.has(origin)) {
    return Response.json({ success: false, error: "Registration must be completed from the official RECODE website." }, { status: 403, headers: cors });
  }

  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email) || email.length > 254) {
      return Response.json({ success: false, error: "Enter a valid email address." }, { status: 400, headers: cors });
    }
    if (password.length < 8 || password.length > 128) {
      return Response.json({ success: false, error: "Choose a password with at least 8 characters." }, { status: 400, headers: cors });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("Registration service is not configured.");

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { account_type: "recode_participant" },
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("already") || message.includes("registered") || message.includes("exists")) {
        return Response.json({ success: true, already_exists: true }, { headers: cors });
      }
      return Response.json({ success: false, error: "We could not create your account. Check your details and try again." }, { status: 400, headers: cors });
    }
    return Response.json({ success: true, already_exists: false, user_id: data.user?.id ?? null }, { headers: cors });
  } catch {
    return Response.json({ success: false, error: "Registration is temporarily unavailable. Please try again." }, { status: 500, headers: cors });
  }
});