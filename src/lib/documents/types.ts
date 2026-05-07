export type DocumentType = "budgetary_quote" | "quote" | "po" | "invoice";

export type DocumentStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "paid"
  | "void";

export const DOCUMENT_TYPE_LABEL: Record<DocumentType, string> = {
  budgetary_quote: "Budgetary Quotation",
  quote: "Quotation",
  po: "Purchase Order",
  invoice: "Tax Invoice",
};

export const DOCUMENT_TYPE_SHORT: Record<DocumentType, string> = {
  budgetary_quote: "Budgetary",
  quote: "Quote",
  po: "PO",
  invoice: "Invoice",
};

export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  paid: "Paid",
  void: "Void",
};

export type DocumentItem = {
  id?: string;
  position: number;
  description: string;
  qty: number;
  unit: string | null;
  unit_price: number;
  tax_rate: number;
  line_total: number;
};

export type DocumentRow = {
  id: string;
  type: DocumentType;
  number: string;
  status: DocumentStatus;
  client_id: string;
  issue_date: string;
  valid_until: string | null;
  currency: string;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  notes: string | null;
  terms: string | null;
  parent_id: string | null;
  created_at: string;
};

export type AppSettings = {
  company_name: string;
  company_address: string | null;
  company_email: string | null;
  company_phone: string | null;
  company_website: string | null;
  gstin: string | null;
  pan: string | null;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  bank_branch: string | null;
  default_terms_quote: string | null;
  default_terms_invoice: string | null;
  default_terms_po: string | null;
  default_terms_budgetary_quote: string | null;
  signature_name: string | null;
  signature_designation: string | null;
};

export type ClientForDoc = {
  id: string;
  company_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
};
