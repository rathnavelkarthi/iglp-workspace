import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Read a required env var at runtime; throws early if missing. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.startsWith("PASTE_") || value.startsWith("change_me")) {
    throw new Error(
      `Missing required env var: ${name}. Check .env.local and set a real value.`
    );
  }
  return value;
}
