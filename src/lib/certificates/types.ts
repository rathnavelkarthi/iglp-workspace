export type CertificateType = "internship" | "completion" | "appreciation";

export const CERTIFICATE_TYPE_LABEL: Record<CertificateType, string> = {
  internship: "Internship Certificate",
  completion: "Completion Certificate",
  appreciation: "Certificate of Appreciation",
};

export type CertificateRow = {
  id: string;
  number: string;
  type: CertificateType;
  user_id: string;
  issue_date: string;
  start_date: string | null;
  end_date: string | null;
  designation: string | null;
  project_title: string | null;
  performance_remark: string | null;
};

export type CertificateRecipient = {
  id: string;
  full_name: string | null;
  email: string;
};
