import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import {
  type AppSettings,
  type ClientForDoc,
  type DocumentItem,
  type DocumentRow,
  DOCUMENT_TYPE_LABEL,
} from "../types";
import { formatINR, isIntraState } from "../totals";

const colors = {
  ink: "#0a0a0a",
  muted: "#525252",
  subtle: "#a3a3a3",
  border: "#e5e5e5",
  brand: "#047857",
  brandSoft: "#ecfdf5",
};

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 9.5,
    color: colors.ink,
    fontFamily: "Helvetica",
    lineHeight: 1.4,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: {
    fontSize: 14,
    fontWeight: 700,
    letterSpacing: 1,
    color: colors.brand,
  },
  brandSub: {
    fontSize: 8,
    color: colors.muted,
    marginTop: 4,
    maxWidth: 260,
  },
  docMeta: { textAlign: "right" },
  docType: {
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  docNumber: { fontSize: 10, color: colors.muted, marginTop: 2 },
  metaRow: { flexDirection: "row", marginTop: 2 },
  metaLabel: {
    width: 64,
    color: colors.subtle,
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  metaValue: { fontSize: 9 },
  twoCol: { flexDirection: "row", gap: 24, marginBottom: 24 },
  block: { flex: 1 },
  blockHead: {
    fontSize: 8,
    color: colors.subtle,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  blockBody: { fontSize: 9.5, lineHeight: 1.5 },
  bold: { fontWeight: 700 },
  table: {
    borderTopWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableHead: {
    backgroundColor: colors.brandSoft,
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  th: {
    fontSize: 8,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    fontWeight: 700,
  },
  cellNo: { width: 22 },
  cellDesc: { flex: 1, paddingRight: 6 },
  cellQty: { width: 50, textAlign: "right" },
  cellRate: { width: 70, textAlign: "right" },
  cellTax: { width: 40, textAlign: "right" },
  cellTotal: { width: 80, textAlign: "right" },
  totalsBlock: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 4,
  },
  totalsTable: { width: 240 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  totalRowGrand: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: colors.ink,
    marginTop: 4,
  },
  totalLabel: { color: colors.muted },
  grandLabel: { fontWeight: 700, fontSize: 11 },
  grandValue: { fontWeight: 700, fontSize: 11 },
  notesBlock: { marginTop: 24 },
  notesHead: {
    fontSize: 8,
    color: colors.subtle,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  notesBody: { fontSize: 9, color: colors.muted, lineHeight: 1.5 },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: colors.border,
    fontSize: 8,
    color: colors.subtle,
  },
  signatureBlock: {
    marginTop: 36,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  signatureBox: { width: 200, alignItems: "center" },
  signatureLine: {
    borderTopWidth: 1,
    borderColor: colors.ink,
    width: "100%",
    marginTop: 30,
    paddingTop: 4,
    textAlign: "center",
  },
  budgetaryBanner: {
    backgroundColor: "#fef3c7",
    color: "#92400e",
    padding: 6,
    fontSize: 8,
    textAlign: "center",
    marginBottom: 14,
    letterSpacing: 0.5,
  },
});

export function DocumentPdf({
  document,
  items,
  client,
  settings,
}: {
  document: DocumentRow;
  items: DocumentItem[];
  client: ClientForDoc;
  settings: AppSettings;
}) {
  const intra = isIntraState(settings.gstin, client.gstin);
  const docTitle = DOCUMENT_TYPE_LABEL[document.type];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {document.type === "budgetary_quote" ? (
          <Text style={styles.budgetaryBanner}>
            FOR BUDGETARY PURPOSES ONLY — NOT A FORMAL OFFER
          </Text>
        ) : null}

        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>{settings.company_name}</Text>
            {settings.company_address ? (
              <Text style={styles.brandSub}>{settings.company_address}</Text>
            ) : null}
            <Text style={styles.brandSub}>
              {[settings.company_email, settings.company_phone, settings.company_website]
                .filter(Boolean)
                .join("  ·  ")}
            </Text>
            {settings.gstin ? (
              <Text style={styles.brandSub}>GSTIN: {settings.gstin}</Text>
            ) : null}
          </View>
          <View style={styles.docMeta}>
            <Text style={styles.docType}>{docTitle}</Text>
            <Text style={styles.docNumber}>{document.number}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issued</Text>
              <Text style={styles.metaValue}>{formatDate(document.issue_date)}</Text>
            </View>
            {document.valid_until ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>
                  {document.type === "invoice" ? "Due" : "Valid till"}
                </Text>
                <Text style={styles.metaValue}>
                  {formatDate(document.valid_until)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.block}>
            <Text style={styles.blockHead}>
              {document.type === "po" ? "Vendor" : "Bill to"}
            </Text>
            <Text style={[styles.blockBody, styles.bold]}>
              {client.company_name}
            </Text>
            {client.contact_name ? (
              <Text style={styles.blockBody}>Attn: {client.contact_name}</Text>
            ) : null}
            {client.address ? (
              <Text style={styles.blockBody}>{client.address}</Text>
            ) : null}
            {client.email ? (
              <Text style={styles.blockBody}>{client.email}</Text>
            ) : null}
            {client.phone ? (
              <Text style={styles.blockBody}>{client.phone}</Text>
            ) : null}
            {client.gstin ? (
              <Text style={styles.blockBody}>GSTIN: {client.gstin}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHead}>
            <Text style={[styles.th, styles.cellNo]}>#</Text>
            <Text style={[styles.th, styles.cellDesc]}>Description</Text>
            <Text style={[styles.th, styles.cellQty]}>Qty</Text>
            <Text style={[styles.th, styles.cellRate]}>Rate</Text>
            <Text style={[styles.th, styles.cellTax]}>GST</Text>
            <Text style={[styles.th, styles.cellTotal]}>Amount</Text>
          </View>
          {items.map((it, i) => (
            <View key={it.id ?? i} style={styles.tableRow}>
              <Text style={styles.cellNo}>{i + 1}</Text>
              <Text style={styles.cellDesc}>
                {it.description}
                {it.unit ? `  (${it.unit})` : ""}
              </Text>
              <Text style={styles.cellQty}>{it.qty}</Text>
              <Text style={styles.cellRate}>{formatINR(it.unit_price)}</Text>
              <Text style={styles.cellTax}>{it.tax_rate}%</Text>
              <Text style={styles.cellTotal}>{formatINR(it.line_total)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBlock}>
          <View style={styles.totalsTable}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text>{formatINR(document.subtotal)}</Text>
            </View>
            {intra ? (
              <>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>CGST</Text>
                  <Text>{formatINR(document.tax_total / 2)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>SGST</Text>
                  <Text>{formatINR(document.tax_total / 2)}</Text>
                </View>
              </>
            ) : (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>IGST</Text>
                <Text>{formatINR(document.tax_total)}</Text>
              </View>
            )}
            <View style={styles.totalRowGrand}>
              <Text style={styles.grandLabel}>Total</Text>
              <Text style={styles.grandValue}>
                {formatINR(document.grand_total)}
              </Text>
            </View>
          </View>
        </View>

        {document.notes ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesHead}>Notes</Text>
            <Text style={styles.notesBody}>{document.notes}</Text>
          </View>
        ) : null}

        {document.terms ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesHead}>Terms &amp; conditions</Text>
            <Text style={styles.notesBody}>{document.terms}</Text>
          </View>
        ) : null}

        {document.type === "invoice" && settings.bank_account_no ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesHead}>Bank details</Text>
            <Text style={styles.notesBody}>
              {settings.bank_name ? `${settings.bank_name} · ` : ""}
              A/c {settings.bank_account_no}
              {settings.bank_ifsc ? ` · IFSC ${settings.bank_ifsc}` : ""}
              {settings.bank_branch ? ` · ${settings.bank_branch}` : ""}
            </Text>
          </View>
        ) : null}

        <View style={styles.signatureBlock}>
          <View style={styles.signatureBox}>
            <Text style={styles.signatureLine}>
              {settings.signature_name ?? "Authorised Signatory"}
            </Text>
            {settings.signature_designation ? (
              <Text style={{ fontSize: 8, color: colors.muted }}>
                {settings.signature_designation}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>{settings.company_name}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
