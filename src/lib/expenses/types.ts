export type ExpenseStatus = "pending" | "approved" | "rejected" | "reimbursed";

export type ExpenseCategory =
  | "travel"
  | "meals"
  | "software"
  | "hardware"
  | "office_supplies"
  | "marketing"
  | "training"
  | "utilities"
  | "other";

export type Expense = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  expense_date: string;
  project_tag: string | null;
  receipt_path: string | null;
  receipt_filename: string | null;
  receipt_mime: string | null;
  status: ExpenseStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  extracted_data: ReceiptExtractionData | null;
  extracted_text: string | null;
  created_at: string;
  updated_at: string;
};

export type ReceiptExtractionData = {
  merchant?: string | null;
  total?: number | null;
  currency?: string | null;
  date?: string | null;
  tax?: number | null;
  payment_method?: string | null;
  line_items?: { description: string; amount: number | null }[];
  notes?: string | null;
};

export type ExpenseWithUser = Expense & {
  user: { id: string; full_name: string | null; email: string } | null;
};

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "travel", label: "Travel" },
  { value: "meals", label: "Meals" },
  { value: "software", label: "Software" },
  { value: "hardware", label: "Hardware" },
  { value: "office_supplies", label: "Office supplies" },
  { value: "marketing", label: "Marketing" },
  { value: "training", label: "Training" },
  { value: "utilities", label: "Utilities" },
  { value: "other", label: "Other" },
];

export const EXPENSE_STATUSES: { value: ExpenseStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "reimbursed", label: "Reimbursed" },
];

export const CATEGORY_LABEL: Record<ExpenseCategory, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.value, c.label])
) as Record<ExpenseCategory, string>;

export const STATUS_LABEL: Record<ExpenseStatus, string> = Object.fromEntries(
  EXPENSE_STATUSES.map((s) => [s.value, s.label])
) as Record<ExpenseStatus, string>;
