-- ============================================================
-- IGLP Workspace — Phase 8.1: Expense receipt OCR
-- Adds Gemini-extracted fields to public.expenses.
-- Run in Supabase SQL Editor.
-- ============================================================

alter table public.expenses
  add column if not exists extracted_data jsonb,
  add column if not exists extracted_text text;

comment on column public.expenses.extracted_data is
  'Structured fields parsed from receipt by Gemini Vision: { merchant, total, currency, date, line_items, tax, payment_method }';
comment on column public.expenses.extracted_text is
  'Raw OCR text of the receipt';
