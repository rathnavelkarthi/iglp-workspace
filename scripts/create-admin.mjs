#!/usr/bin/env node
/**
 * Create a new admin account on the EXISTING Supabase project.
 *
 * - Creates an auth.users row (email pre-confirmed) via the admin API.
 * - The profiles trigger auto-inserts the profile row.
 * - Promotes that profile to role 'admin'.
 *
 * Usage (run in YOUR terminal so credentials stay out of any chat transcript):
 *
 *   # Auto-generate a strong password:
 *   node scripts/create-admin.mjs admin2@internnationalgarudas.com
 *
 *   # Or supply your own password:
 *   node scripts/create-admin.mjs admin2@internnationalgarudas.com "MyChosenPassw0rd!"
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";

// --- load .env.local (no dep) ---
const envPath = resolve(process.cwd(), ".env.local");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/create-admin.mjs <email> [password]");
  process.exit(1);
}

// Generate a strong password if none supplied: 24 url-safe chars.
function genPassword() {
  return randomBytes(18).toString("base64url"); // ~24 chars, no ambiguous symbols
}
const password = process.argv[3] || genPassword();
const generated = !process.argv[3];

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// 1. Create the auth user (email pre-confirmed).
const { data: created, error: createErr } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (createErr) {
  console.error("createUser failed:", createErr.message);
  process.exit(1);
}
const userId = created.user.id;

// 2. Promote the auto-created profile to admin.
//    (small retry in case the trigger insert lands a moment later)
let profile = null;
for (let attempt = 0; attempt < 5 && !profile; attempt++) {
  const { data } = await supabase
    .from("profiles")
    .update({ role: "admin", department: "operations", is_active: true })
    .eq("id", userId)
    .select("id, email, role, department")
    .maybeSingle();
  if (data) profile = data;
  else await new Promise((r) => setTimeout(r, 400));
}

if (!profile) {
  console.error(
    `\n⚠️  User created (id ${userId}) but profile row not found to promote.\n` +
      `   Run: node scripts/seed-admin.mjs  with ADMIN_EMAIL=${email}`
  );
  process.exit(1);
}

console.log("\n✅ New admin created.\n");
console.log("  Username (email):", email);
console.log("  Password:        ", password, generated ? "(auto-generated)" : "(you supplied)");
console.log("  User id:         ", userId);
console.log("  Role:            ", profile.role);
console.log(
  "\n⚠️  Store this password in a password manager now.\n" +
    "   It is NOT recoverable later (Supabase only stores a one-way hash).\n"
);
