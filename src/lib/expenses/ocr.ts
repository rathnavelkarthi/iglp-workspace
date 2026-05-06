import { GoogleGenAI } from "@google/genai";

export type ReceiptExtraction = {
  merchant: string | null;
  total: number | null;
  currency: string | null;
  date: string | null; // YYYY-MM-DD
  tax: number | null;
  payment_method: string | null;
  line_items: { description: string; amount: number | null }[];
  notes: string | null;
};

export type OcrResult = {
  data: ReceiptExtraction;
  raw_text: string;
};

const MODEL = "gemini-2.5-flash";

const SYSTEM_INSTRUCTION = `You are an expert receipt/invoice/bill parser. Extract structured fields from a receipt image or PDF.

Return ONLY valid JSON matching this schema (no markdown, no commentary):
{
  "merchant": string | null,            // store/vendor name
  "total": number | null,               // grand total amount as a number (no currency symbol)
  "currency": string | null,            // ISO code if visible (e.g. "INR", "USD"); otherwise the symbol's likely code
  "date": string | null,                // YYYY-MM-DD if a date is visible, else null
  "tax": number | null,                 // total tax/GST/VAT amount if shown
  "payment_method": string | null,      // e.g. "Cash", "Visa ****1234", "UPI"
  "line_items": [{ "description": string, "amount": number | null }],
  "notes": string | null,               // anything notable a reviewer should see
  "raw_text": string                    // full readable text on the receipt, line-broken with \\n
}

Rules:
- Numbers must be plain numbers (e.g. 1234.50), not strings.
- If a field is not visible or you are unsure, set it to null. Never invent.
- For Indian receipts default currency to "INR" if the symbol is ₹ or Rs.
- If the document is not a receipt at all, return all fields null with a notes value explaining what it is.`;

export async function parseReceipt(
  bytes: Uint8Array,
  mimeType: string
): Promise<OcrResult | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const base64 = Buffer.from(bytes).toString("base64");

  let response;
  try {
    response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType, data: base64 } },
            { text: "Parse this receipt." },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        temperature: 0,
      },
    });
  } catch (err) {
    console.error("[ocr] Gemini call failed:", err);
    return null;
  }

  const text = response.text ?? "";
  if (!text.trim()) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      parsed = JSON.parse(m[0]);
    } catch {
      return null;
    }
  }

  const num = (v: unknown): number | null => {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const n = Number(v.replace(/[^\d.\-]/g, ""));
      return Number.isFinite(n) ? n : null;
    }
    return null;
  };
  const str = (v: unknown): string | null =>
    typeof v === "string" && v.trim() ? v.trim() : null;

  const items = Array.isArray(parsed.line_items)
    ? (parsed.line_items as unknown[])
        .map((it) => {
          if (!it || typeof it !== "object") return null;
          const o = it as Record<string, unknown>;
          const desc = str(o.description);
          if (!desc) return null;
          return { description: desc, amount: num(o.amount) };
        })
        .filter((x): x is { description: string; amount: number | null } => !!x)
    : [];

  const data: ReceiptExtraction = {
    merchant: str(parsed.merchant),
    total: num(parsed.total),
    currency: str(parsed.currency),
    date: str(parsed.date),
    tax: num(parsed.tax),
    payment_method: str(parsed.payment_method),
    line_items: items,
    notes: str(parsed.notes),
  };

  return {
    data,
    raw_text: str(parsed.raw_text) ?? "",
  };
}
