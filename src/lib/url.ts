/**
 * Resolve the canonical public URL for this deployment.
 *
 * Priority:
 *   1. NEXT_PUBLIC_APP_URL  — set this to the production domain
 *      (e.g. https://iglp-workspace.vercel.app or a custom domain).
 *   2. VERCEL_PROJECT_PRODUCTION_URL — Vercel-injected production host.
 *   3. VERCEL_URL — Vercel-injected per-deployment host (covers previews).
 *   4. http://localhost:3000 — local dev fallback.
 *
 * Always returns an absolute URL with no trailing slash.
 */
export function getAppUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return stripTrailingSlash(explicit);

  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodHost) return `https://${stripTrailingSlash(prodHost)}`;

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) return `https://${stripTrailingSlash(vercelHost)}`;

  return "http://localhost:3000";
}

function stripTrailingSlash(s: string): string {
  return s.endsWith("/") ? s.slice(0, -1) : s;
}
