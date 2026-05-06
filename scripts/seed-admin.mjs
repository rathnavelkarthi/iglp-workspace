#!/usr/bin/env node
/**
 * Seed admin — promotes a user to 'admin' role.
 *
 * Usage:
 *   1. Run the 0001_profiles.sql migration in Supabase SQL Editor.
 *   2. Sign in once via the app with the admin email → this creates the
 *      auth.users row + auto-inserts a profile (via trigger).
 *   3. Run:  node scripts/seed-admin.mjs
 *      (reads ADMIN_EMAIL from .env.local, defaults to rathnavelkarthi1@gmail.com)
 *
 * Requires: SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL in .env.local
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// --- tiny .env.local loader (no deps) ---
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, "..", ".env.local");
try {
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  console.error("❌ Could not read .env.local at", envPath);
  process.exit(1);
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL ?? "rathnavelkarthi1@gmail.com";

if (!SUPABASE_URL || !SERVICE_ROLE || SERVICE_ROLE.startsWith("PASTE_")) {
  console.error(
    "❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

console.log(`🌱 Promoting ${ADMIN_EMAIL} to admin…`);

const { data, error } = await supabase
  .from("profiles")
  .update({ role: "admin", department: "operations", is_active: true })
  .eq("email", ADMIN_EMAIL)
  .select("id, email, role, department")
  .maybeSingle();

if (error) {
  console.error("❌ Update failed:", error.message);
  process.exit(1);
}

if (!data) {
  console.error(
    `❌ No profile row for ${ADMIN_EMAIL}.\n` +
      `   Sign in once via the app at /login with that email to create it,\n` +
      `   then re-run this script.`
  );
  process.exit(1);
}

console.log("✅ Done. Profile:", data);
