# Deployment Guide — IGLP Workspace

This application is built with **Next.js 15**, **Supabase**, and **Tailwind CSS**. The recommended deployment path is **Vercel** + **Supabase Cloud**.

---

## 1. Supabase Setup (Database & Auth)

1.  **Create a Project**: Go to [supabase.com](https://supabase.com) and create a new project.
2.  **Run Migrations**:
    *   Go to **SQL Editor** in the Supabase dashboard.
    *   Open the `supabase/migrations/` folder in your code.
    *   Paste and run each `.sql` file **in numerical order** (0001, 0002, etc.).
    *   *Important*: For the chat system, run `1778048682_chat.sql` and the subsequent fix scripts.
3.  **Get API Keys**:
    *   Go to **Project Settings → API**.
    *   Copy the `Project URL`, `anon public` key, and `service_role` secret.
4.  **Configure Authentication**:
    *   Go to **Authentication → Providers**.
    *   Enable **Google** (if using SSO) and follow the instructions to add your Google Client ID/Secret.
    *   Update **Site URL** to your Vercel URL (e.g., `https://your-app.vercel.app`) and add `https://your-app.vercel.app/auth/callback` to the redirect whitelist.

---

## 2. Vercel Deployment (Frontend)

1.  **Connect GitHub**: Go to [vercel.com](https://vercel.com), click **New Project**, and import your `iglp-workspace` repository.
2.  **Add Environment Variables**: In the Vercel setup, add the following (from your `.env.local`):
    *   `NEXT_PUBLIC_SUPABASE_URL`
    *   `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    *   `SUPABASE_SERVICE_ROLE_KEY`
    *   `RESEND_API_KEY`
    *   `RESEND_FROM_EMAIL`
    *   `NEXT_PUBLIC_APP_URL` (Set this to `https://iglp-workspace.vercel.app`)
    *   `CRON_SECRET` (A long random string)
3.  **Deploy**: Click **Deploy**. Vercel will automatically build and serve your app.

---

## 3. Post-Deployment Setup

1.  **Promote Admin**:
    *   Once the app is live, sign in once with your email (e.g., `rathnavelkarthi1@gmail.com`).
    *   Go to your Supabase dashboard **SQL Editor**.
    *   Run: `UPDATE profiles SET role = 'admin' WHERE email = 'rathnavelkarthi1@gmail.com';`
2.  **Set Up Cron**:
    *   If you need the weekly digest, set up a GitHub Action or Vercel Cron to hit `https://your-app.vercel.app/api/cron/weekly-digest` using the `CRON_SECRET` in the header.

---

## Troubleshooting

*   **Images not loading**: Ensure you've uploaded `backround.png` to the `public/` folder (already done in this repo).
*   **Auth Loops**: Double-check your `NEXT_PUBLIC_APP_URL` and Supabase redirect settings.
