import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Svg,
  Path,
  Line,
  Circle,
} from "@react-pdf/renderer";
import {
  type CertificateRow,
  type CertificateRecipient,
  CERTIFICATE_TYPE_LABEL,
} from "./types";
import type { AppSettings } from "@/lib/documents/types";

// ─── Design tokens ────────────────────────────────────────────
const C = {
  emerald: "#047857",
  emeraldDk: "#065f46",
  emeraldLt: "#ecfdf5",
  gold: "#b45309",
  ink: "#0c0a09",
  muted: "#44403c",
  subtle: "#a8a29e",
  border: "#d6d3d1",
  soft: "#e7e5e4",
  paper: "#ffffff",
} as const;

// Landscape A4: 842 × 595 pt
const BAND_H = 56; // emerald header band height
const PAD_X = 50; // horizontal padding for footer
const CORN = 26; // corner ornament arm length

// ─── Styles ───────────────────────────────────────────────────
const S = StyleSheet.create({
  page: {
    width: 842,
    height: 595,
    backgroundColor: C.paper,
  },

  // Emerald header band
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: BAND_H,
    backgroundColor: C.emerald,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: PAD_X,
  },
  bandCo: {
    fontSize: 21,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    letterSpacing: 2,
  },
  bandSite: {
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: "rgba(255,255,255,0.48)",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  bandNo: {
    fontSize: 8,
    fontFamily: "Courier",
    color: "rgba(255,255,255,0.65)",
    letterSpacing: 1,
    textAlign: "right",
  },
  bandTyp: {
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: "rgba(255,255,255,0.38)",
    marginTop: 2,
    letterSpacing: 0.5,
    textAlign: "right",
  },

  // Gold accent stripe below band
  goldStripe: {
    position: "absolute",
    top: BAND_H,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: C.gold,
  },

  // Double frame
  outerFrame: {
    position: "absolute",
    top: BAND_H + 15,
    left: 18,
    right: 18,
    bottom: 14,
    borderWidth: 0.75,
    borderColor: C.border,
  },
  innerFrame: {
    position: "absolute",
    top: BAND_H + 19,
    left: 22,
    right: 22,
    bottom: 18,
    borderWidth: 0.25,
    borderColor: C.soft,
  },

  // Centred content
  content: {
    position: "absolute",
    top: BAND_H + 15,
    left: 18,
    right: 18,
    bottom: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 80,
    paddingBottom: 44, // clear of footer
  },

  // Title
  certTitle: {
    fontSize: 38,
    fontFamily: "Times-Bold",
    color: C.ink,
    letterSpacing: 7,
    textAlign: "center",
    textTransform: "uppercase",
  },
  certType: {
    fontSize: 9.5,
    fontFamily: "Helvetica",
    color: C.emerald,
    letterSpacing: 3,
    textTransform: "uppercase",
    textAlign: "center",
    marginTop: 5,
  },

  // Certify phrase
  certifyPhr: {
    fontSize: 9,
    fontFamily: "Times-Italic",
    color: C.muted,
    textAlign: "center",
    letterSpacing: 0.5,
    marginTop: 18,
  },

  // Recipient
  recipientName: {
    fontSize: 31,
    fontFamily: "Times-BoldItalic",
    color: C.emeraldDk,
    textAlign: "center",
    marginTop: 7,
    marginBottom: 11,
    letterSpacing: 0.5,
  },

  // Body copy
  body: {
    fontSize: 10.5,
    fontFamily: "Times-Roman",
    color: C.muted,
    textAlign: "center",
    maxWidth: 510,
    lineHeight: 1.8,
  },
  bold: {
    fontFamily: "Times-Bold",
    color: C.ink,
  },
  remark: {
    fontSize: 9.5,
    fontFamily: "Times-Italic",
    color: C.subtle,
    textAlign: "center",
    maxWidth: 460,
    lineHeight: 1.6,
    marginTop: 12,
  },

  // Footer
  footer: {
    position: "absolute",
    bottom: 18,
    left: PAD_X,
    right: PAD_X,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  signBlock: {
    alignItems: "center",
    width: 180,
  },
  signLine: {
    width: "100%",
    height: 0.5,
    backgroundColor: C.border,
    marginBottom: 5,
  },
  signLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: C.ink,
    textAlign: "center",
  },
  signSub: {
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: C.subtle,
    textAlign: "center",
    marginTop: 1,
  },
  sealLabel: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: C.emerald,
    textAlign: "center",
    letterSpacing: 1,
    marginTop: 4,
    textTransform: "uppercase",
  },
  sealNo: {
    fontSize: 6.5,
    fontFamily: "Courier",
    color: C.subtle,
    textAlign: "center",
    marginTop: 1.5,
    letterSpacing: 0.5,
  },
});

// ─── Date formatter ───────────────────────────────────────────
function fmt(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
}

// ─── SVG decorative divider (line ◆ line) ────────────────────
function Divider() {
  return (
    <Svg width={220} height={12} style={{ marginTop: 10, marginBottom: 3 }}>
      <Line x1={0} y1={6} x2={96} y2={6} stroke={C.soft} strokeWidth={0.6} />
      <Path d="M 110 2 L 115 6 L 110 10 L 105 6 Z" fill={C.emerald} />
      <Line x1={124} y1={6} x2={220} y2={6} stroke={C.soft} strokeWidth={0.6} />
    </Svg>
  );
}

// ─── Corner ornaments ─────────────────────────────────────────
function CornerTL() {
  return (
    <Svg
      width={CORN}
      height={CORN}
      style={{ position: "absolute", top: BAND_H + 21, left: 24 }}
    >
      <Path
        d={`M 0 ${CORN} L 0 0 L ${CORN} 0`}
        stroke={C.emerald}
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}
function CornerTR() {
  return (
    <Svg
      width={CORN}
      height={CORN}
      style={{ position: "absolute", top: BAND_H + 21, right: 24 }}
    >
      <Path
        d={`M 0 0 L ${CORN} 0 L ${CORN} ${CORN}`}
        stroke={C.emerald}
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}
function CornerBL() {
  return (
    <Svg
      width={CORN}
      height={CORN}
      style={{ position: "absolute", bottom: 20, left: 24 }}
    >
      <Path
        d={`M 0 0 L 0 ${CORN} L ${CORN} ${CORN}`}
        stroke={C.emerald}
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}
function CornerBR() {
  return (
    <Svg
      width={CORN}
      height={CORN}
      style={{ position: "absolute", bottom: 20, right: 24 }}
    >
      <Path
        d={`M ${CORN} 0 L ${CORN} ${CORN} L 0 ${CORN}`}
        stroke={C.emerald}
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}

// ─── Footer seal ──────────────────────────────────────────────
function Seal({ number }: { number: string }) {
  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={46} height={46}>
        <Circle
          cx={23}
          cy={23}
          r={21}
          stroke={C.emerald}
          strokeWidth={1}
          fill={C.emeraldLt}
        />
        <Circle
          cx={23}
          cy={23}
          r={16}
          stroke={C.border}
          strokeWidth={0.4}
          fill="none"
        />
      </Svg>
      <Text style={S.sealLabel}>Verified</Text>
      <Text style={S.sealNo}>{number}</Text>
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────
export function CertificatePdf({
  certificate,
  recipient,
  settings,
}: {
  certificate: CertificateRow;
  recipient: CertificateRecipient;
  settings: AppSettings | null;
}) {
  const co = settings?.company_name ?? "IGLP Workspace";
  const site = settings?.company_website?.replace(/^https?:\/\//, "") ?? "";
  const sigName = settings?.signature_name ?? "Authorised Signatory";
  const sigRole = settings?.signature_designation ?? co;

  const typeLabel = CERTIFICATE_TYPE_LABEL[certificate.type];
  const name = recipient.full_name ?? recipient.email;
  const isInternship = certificate.type === "internship";
  const isCompletion = certificate.type === "completion";

  const period =
    certificate.start_date && certificate.end_date
      ? `from ${fmt(certificate.start_date)} to ${fmt(certificate.end_date)}`
      : null;

  const projectTitle = certificate.project_title;
  const designation = certificate.designation ?? "Intern";

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={S.page}>
        {/* ── Emerald header band ── */}
        <View style={S.band}>
          <View>
            <Text style={S.bandCo}>{co}</Text>
            {site ? <Text style={S.bandSite}>{site}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={S.bandNo}>{certificate.number}</Text>
            <Text style={S.bandTyp}>{typeLabel}</Text>
          </View>
        </View>

        {/* ── Gold accent stripe ── */}
        <View style={S.goldStripe} />

        {/* ── Frames ── */}
        <View style={S.outerFrame} />
        <View style={S.innerFrame} />

        {/* ── Corner ornaments ── */}
        <CornerTL />
        <CornerTR />
        <CornerBL />
        <CornerBR />

        {/* ── Centred content ── */}
        <View style={S.content}>
          <Text style={S.certTitle}>Certificate</Text>
          <Divider />
          <Text style={S.certType}>{typeLabel}</Text>

          <Text style={S.certifyPhr}>This is to certify that</Text>
          <Text style={S.recipientName}>{name}</Text>

          {isInternship ? (
            <Text style={S.body}>
              {"has successfully completed an internship as a "}
              <Text style={S.bold}>{designation}</Text>
              {" with "}
              <Text style={S.bold}>{co}</Text>
              {period ? `, ${period}` : ""}
              {".\n"}
              {projectTitle
                ? `During this period, they worked on "${projectTitle}".`
                : ""}
            </Text>
          ) : isCompletion ? (
            <Text style={S.body}>
              {"has successfully completed "}
              <Text style={S.bold}>
                {projectTitle ? `"${projectTitle}"` : "the assigned programme"}
              </Text>
              {" with "}
              <Text style={S.bold}>{co}</Text>
              {period ? `, ${period}` : ""}
              {"."}
            </Text>
          ) : (
            <Text style={S.body}>
              {"is presented this "}
              <Text style={S.bold}>Certificate of Appreciation</Text>
              {" by "}
              <Text style={S.bold}>{co}</Text>
              {projectTitle
                ? ` for outstanding contribution to "${projectTitle}"`
                : " for outstanding contribution"}
              {"."}
            </Text>
          )}

          {certificate.performance_remark ? (
            <Text style={S.remark}>"{certificate.performance_remark}"</Text>
          ) : null}
        </View>

        {/* ── Footer ── */}
        <View style={S.footer}>
          <View style={S.signBlock}>
            <View style={S.signLine} />
            <Text style={S.signLabel}>{fmt(certificate.issue_date)}</Text>
            <Text style={S.signSub}>Date of Issue</Text>
          </View>

          <Seal number={certificate.number} />

          <View style={S.signBlock}>
            <View style={S.signLine} />
            <Text style={S.signLabel}>{sigName}</Text>
            <Text style={S.signSub}>{sigRole}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
