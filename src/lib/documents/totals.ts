import type { DocumentItem } from "./types";

export function computeLineTotal(item: {
  qty: number;
  unit_price: number;
}): number {
  return Number((item.qty * item.unit_price).toFixed(2));
}

export function computeTotals(items: DocumentItem[]): {
  subtotal: number;
  tax_total: number;
  grand_total: number;
} {
  let subtotal = 0;
  let tax_total = 0;
  for (const it of items) {
    const line = computeLineTotal(it);
    subtotal += line;
    tax_total += (line * (it.tax_rate || 0)) / 100;
  }
  subtotal = Number(subtotal.toFixed(2));
  tax_total = Number(tax_total.toFixed(2));
  const grand_total = Number((subtotal + tax_total).toFixed(2));
  return { subtotal, tax_total, grand_total };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Determine GST split: if both supplier and client GSTIN states match → CGST+SGST, else IGST */
export function isIntraState(
  supplierGstin: string | null | undefined,
  clientGstin: string | null | undefined
): boolean {
  if (!supplierGstin || !clientGstin) return false;
  return supplierGstin.slice(0, 2) === clientGstin.slice(0, 2);
}
