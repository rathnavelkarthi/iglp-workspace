import { Resend } from "resend";
import { getAppUrl } from "@/lib/url";

let client: Resend | null = null;

export function getResend(): Resend {
  if (client) return client;
  const key = process.env.RESEND_API_KEY;
  if (!key || key.startsWith("PASTE_")) {
    throw new Error("RESEND_API_KEY is not set");
  }
  client = new Resend(key);
  return client;
}

export function getFromAddress(): string {
  return process.env.RESEND_FROM_EMAIL || "IGLP Workspace <onboarding@resend.dev>";
}

export function appUrl(): string {
  return getAppUrl();
}
