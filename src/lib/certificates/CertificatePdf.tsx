import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import {
  type CertificateRow,
  type CertificateRecipient,
  CERTIFICATE_TYPE_LABEL,
} from "./types";
import type { AppSettings } from "@/lib/documents/types";

const colors = {
  ink: "#0a0a0a",
  muted: "#525252",
  subtle: "#a3a3a3",
  brand: "#047857",
  brandSoft: "#ecfdf5",
  border: "#0a0a0a",
};

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    color: colors.ink,
    fontSize: 11,
    lineHeight: 1.5,
  },
  outerBorder: {
    borderWidth: 4,
    borderColor: colors.brand,
    padding: 6,
    height: "100%",
  },
  innerBorder: {
    borderWidth: 1,
    borderColor: colors.brand,
    padding: 28,
    height: "100%",
    alignItems: "center",
  },
  brand: {
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: 3,
    color: colors.brand,
    textAlign: "center",
  },
  brandTagline: {
    fontSize: 9,
    color: colors.muted,
    marginTop: 4,
    textAlign: "center",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  rule: {
    width: 80,
    height: 2,
    backgroundColor: colors.brand,
    marginVertical: 16,
  },
  certTitle: {
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: 4,
    textTransform: "uppercase",
    color: colors.ink,
    textAlign: "center",
  },
  certSubtitle: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 6,
    letterSpacing: 2,
    textTransform: "uppercase",
    textAlign: "center",
  },
  awardedTo: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 26,
    textAlign: "center",
  },
  recipientName: {
    fontSize: 26,
    fontWeight: 700,
    marginTop: 8,
    marginBottom: 14,
    textAlign: "center",
    letterSpacing: 1,
  },
  body: {
    fontSize: 11,
    textAlign: "center",
    color: colors.ink,
    maxWidth: 580,
    lineHeight: 1.7,
    marginTop: 6,
  },
  emphasis: { fontWeight: 700 },
  remark: {
    fontSize: 10,
    fontStyle: "italic",
    color: colors.muted,
    marginTop: 18,
    textAlign: "center",
    maxWidth: 540,
  },
  footerRow: {
    position: "absolute",
    bottom: 56,
    left: 64,
    right: 64,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  signBlock: { alignItems: "center", width: 200 },
  signLine: {
    borderTopWidth: 1,
    borderColor: colors.ink,
    width: "100%",
    paddingTop: 4,
    fontSize: 10,
    textAlign: "center",
  },
  signSub: { fontSize: 8, color: colors.muted, textAlign: "center" },
  meta: {
    fontSize: 8,
    color: colors.subtle,
    textAlign: "center",
  },
});

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function CertificatePdf({
  certificate,
  recipient,
  settings,
}: {
  certificate: CertificateRow;
  recipient: CertificateRecipient;
  settings: AppSettings;
}) {
  const isInternship = certificate.type === "internship";
  const period =
    certificate.start_date && certificate.end_date
      ? `from ${formatDate(certificate.start_date)} to ${formatDate(
          certificate.end_date
        )}`
      : null;

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.outerBorder}>
          <View style={styles.innerBorder}>
            <Text style={styles.brand}>{settings.company_name}</Text>
            {settings.company_website ? (
              <Text style={styles.brandTagline}>
                {settings.company_website.replace(/^https?:\/\//, "")}
              </Text>
            ) : null}

            <View style={styles.rule} />

            <Text style={styles.certTitle}>Certificate</Text>
            <Text style={styles.certSubtitle}>
              {CERTIFICATE_TYPE_LABEL[certificate.type]}
            </Text>

            <Text style={styles.awardedTo}>This is to certify that</Text>
            <Text style={styles.recipientName}>
              {recipient.full_name ?? recipient.email}
            </Text>

            {isInternship ? (
              <Text style={styles.body}>
                has successfully completed an internship as a{" "}
                <Text style={styles.emphasis}>
                  {certificate.designation ?? "Intern"}
                </Text>{" "}
                with <Text style={styles.emphasis}>{settings.company_name}</Text>
                {period ? `, ${period}` : ""}.
                {certificate.project_title
                  ? `\nDuring this period, they worked on "${certificate.project_title}".`
                  : ""}
              </Text>
            ) : certificate.type === "completion" ? (
              <Text style={styles.body}>
                has successfully completed{" "}
                {certificate.project_title
                  ? `"${certificate.project_title}"`
                  : "the assigned program"}{" "}
                with <Text style={styles.emphasis}>{settings.company_name}</Text>
                {period ? `, ${period}` : ""}.
              </Text>
            ) : (
              <Text style={styles.body}>
                is presented this certificate of appreciation by{" "}
                <Text style={styles.emphasis}>{settings.company_name}</Text>{" "}
                {certificate.project_title
                  ? `for outstanding contribution to "${certificate.project_title}"`
                  : "for outstanding contribution"}
                .
              </Text>
            )}

            {certificate.performance_remark ? (
              <Text style={styles.remark}>
                “{certificate.performance_remark}”
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.signBlock}>
            <Text style={styles.signLine}>Issued on</Text>
            <Text style={styles.signSub}>{formatDate(certificate.issue_date)}</Text>
          </View>
          <View style={styles.signBlock}>
            <Text style={styles.signLine}>
              {settings.signature_name ?? "Authorised Signatory"}
            </Text>
            <Text style={styles.signSub}>
              {settings.signature_designation ?? settings.company_name}
            </Text>
          </View>
        </View>

        <View style={{ position: "absolute", bottom: 24, left: 0, right: 0 }}>
          <Text style={styles.meta}>Certificate No. {certificate.number}</Text>
        </View>
      </Page>
    </Document>
  );
}
