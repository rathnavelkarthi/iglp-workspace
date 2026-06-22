import {
  Document,
  Page,
  Text,
  View,
  Image,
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

// ─── Design tokens ─────────────────────────────────────────────────────────
//  Palette: deep royal navy + antique gold  — matches the Garudas eagle brand
// ──────────────────────────────────────────────────────────────────────────
const C = {
  // Royal navy  (header band, title, borders)
  navy: "#0B2353",
  navyDk: "#071640",
  navyLt: "#1A3A7C",

  // Antique gold  (accents, dividers, ornaments — matches the eagle colour)
  gold: "#C8961C",
  goldDk: "#9A7014",
  goldLt: "#EDD97A",
  goldBdr: "#D4AF37",

  // Page
  cream: "#EEF4FB", // very light sky-blue — blends with Garudas background
  ink: "#0F172A", // headings / important text
  muted: "#374151", // body copy
  subtle: "#78716C", // labels / subs
  border: "#D4AF37", // frame lines (gold)
  soft: "#E8EDF8", // gentle dividers
} as const;

// Landscape A4: 842 × 595 pt
const BAND_H = 58;
const PAD_X = 52;
const CORN = 28; // corner ornament arm length

// ─── Styles ────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  // ── Page ──
  page: {
    width: 842,
    height: 595,
    backgroundColor: C.cream,
  },

  // ── Background image (Garudas eagle – clearly visible at 40 % opacity) ──
  bgImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 842,
    height: 595,
    opacity: 0.4,
  },

  // ── Translucent white veil over content area so text stays readable ──
  contentVeil: {
    position: "absolute",
    top: 61, // just below gold stripe
    left: 18,
    right: 18,
    bottom: 14,
    backgroundColor: "#FFFFFF",
    opacity: 0.72,
  },

  // ── Navy header band ──
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: BAND_H,
    backgroundColor: C.navy,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: PAD_X,
  },
  bandCo: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 3,
  },
  bandSite: {
    fontSize: 7,
    fontFamily: "Helvetica",
    color: "rgba(255,255,255,0.45)",
    letterSpacing: 0.6,
    marginTop: 2,
  },
  bandNo: {
    fontSize: 8,
    fontFamily: "Courier",
    color: "rgba(255,255,255,0.60)",
    letterSpacing: 1,
    textAlign: "right",
  },
  bandTyp: {
    fontSize: 7,
    fontFamily: "Helvetica",
    color: "rgba(255,255,255,0.35)",
    marginTop: 2.5,
    letterSpacing: 0.6,
    textAlign: "right",
  },

  // ── Gold accent stripe (below band) ──
  goldStripe: {
    position: "absolute",
    top: BAND_H,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: C.gold,
  },
  // Thin secondary line just below gold stripe
  navyStripe: {
    position: "absolute",
    top: BAND_H + 3,
    left: 0,
    right: 0,
    height: 0.75,
    backgroundColor: C.navyLt,
  },

  // ── Double gold frame ──
  outerFrame: {
    position: "absolute",
    top: BAND_H + 16,
    left: 18,
    right: 18,
    bottom: 14,
    borderWidth: 1.2,
    borderColor: C.goldBdr,
  },
  innerFrame: {
    position: "absolute",
    top: BAND_H + 21,
    left: 23,
    right: 23,
    bottom: 19,
    borderWidth: 0.35,
    borderColor: C.goldLt,
  },

  // ── Centred content area ──
  content: {
    position: "absolute",
    top: BAND_H + 16,
    left: 18,
    right: 18,
    bottom: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 84,
    paddingBottom: 46, // clear of footer
  },

  // ── Title ──
  certTitle: {
    fontSize: 38,
    fontFamily: "Times-Bold",
    color: C.navy,
    letterSpacing: 8,
    textAlign: "center",
    textTransform: "uppercase",
  },
  certType: {
    fontSize: 9,
    fontFamily: "Helvetica",
    color: C.gold,
    letterSpacing: 3.5,
    textTransform: "uppercase",
    textAlign: "center",
    marginTop: 4,
  },

  // ── Certify phrase ──
  certifyPhr: {
    fontSize: 9,
    fontFamily: "Times-Italic",
    color: C.muted,
    textAlign: "center",
    letterSpacing: 0.4,
    marginTop: 16,
  },

  // ── Recipient name ──
  recipientName: {
    fontSize: 30,
    fontFamily: "Times-BoldItalic",
    color: C.navy,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 10,
    letterSpacing: 0.5,
  },

  // ── Body copy ──
  body: {
    fontSize: 10.5,
    fontFamily: "Times-Roman",
    color: C.muted,
    textAlign: "center",
    maxWidth: 520,
    lineHeight: 1.85,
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
    lineHeight: 1.65,
    marginTop: 11,
  },

  // ── Footer ──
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
    width: 175,
  },
  signLine: {
    width: "100%",
    height: 0.6,
    backgroundColor: C.goldBdr,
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
    marginTop: 1.5,
  },
  sealLabel: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: C.navy,
    textAlign: "center",
    letterSpacing: 1.2,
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

// ─── Date formatter ────────────────────────────────────────────────────────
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

// ─── Gold decorative divider  (line ◆ line) ───────────────────────────────
function Divider() {
  return (
    <Svg width={240} height={14} style={{ marginTop: 9, marginBottom: 2 }}>
      <Line x1={0} y1={7} x2={102} y2={7} stroke={C.goldLt} strokeWidth={0.7} />
      <Path d="M 120 3 L 126 7 L 120 11 L 114 7 Z" fill={C.gold} />
      <Line
        x1={138}
        y1={7}
        x2={240}
        y2={7}
        stroke={C.goldLt}
        strokeWidth={0.7}
      />
    </Svg>
  );
}

// ─── Corner ornaments (gold) ───────────────────────────────────────────────
function CornerTL() {
  return (
    <Svg
      width={CORN}
      height={CORN}
      style={{ position: "absolute", top: BAND_H + 23, left: 25 }}
    >
      <Path
        d={`M 0 ${CORN} L 0 0 L ${CORN} 0`}
        stroke={C.gold}
        strokeWidth={1.6}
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
      style={{ position: "absolute", top: BAND_H + 23, right: 25 }}
    >
      <Path
        d={`M 0 0 L ${CORN} 0 L ${CORN} ${CORN}`}
        stroke={C.gold}
        strokeWidth={1.6}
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
      style={{ position: "absolute", bottom: 21, left: 25 }}
    >
      <Path
        d={`M 0 0 L 0 ${CORN} L ${CORN} ${CORN}`}
        stroke={C.gold}
        strokeWidth={1.6}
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
      style={{ position: "absolute", bottom: 21, right: 25 }}
    >
      <Path
        d={`M ${CORN} 0 L ${CORN} ${CORN} L 0 ${CORN}`}
        stroke={C.gold}
        strokeWidth={1.6}
        fill="none"
      />
    </Svg>
  );
}

// ─── Official seal (navy + gold) ──────────────────────────────────────────
function Seal({ number }: { number: string }) {
  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={50} height={50}>
        {/* Outer ring – gold */}
        <Circle
          cx={25}
          cy={25}
          r={23}
          stroke={C.gold}
          strokeWidth={1.4}
          fill={C.cream}
        />
        {/* Inner ring – navy */}
        <Circle
          cx={25}
          cy={25}
          r={17}
          stroke={C.navy}
          strokeWidth={0.6}
          fill="none"
        />
        {/* Star dot pattern – 8 dots around the inner circle */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const x = 25 + 13 * Math.cos(rad);
          const y = 25 + 13 * Math.sin(rad);
          return <Circle key={i} cx={x} cy={y} r={1} fill={C.gold} />;
        })}
        {/* Centre diamond */}
        <Path d="M 25 20 L 28 25 L 25 30 L 22 25 Z" fill={C.navy} />
      </Svg>
      <Text style={S.sealLabel}>Official</Text>
      <Text style={S.sealNo}>{number}</Text>
    </View>
  );
}

// ─── Main component ────────────────────────────────────────────────────────
export function CertificatePdf({
  certificate,
  recipient,
  settings,
  bgImagePath,
}: {
  certificate: CertificateRow;
  recipient: CertificateRecipient;
  settings: AppSettings | null;
  /** Absolute path to public/garudas-bg.png supplied by the route handler */
  bgImagePath?: string;
}) {
  const co = settings?.company_name ?? "LAMS Workspace";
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
        {/* ── Garudas background (watermark, 13 % opacity) ── */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {bgImagePath ? <Image src={bgImagePath} style={S.bgImage} /> : null}

        {/* ── White veil so text stays crisp over the coloured background ── */}
        <View style={S.contentVeil} />

        {/* ── Royal-navy header band ── */}
        <View style={S.band}>
          <View>
            <Text style={S.bandCo}>{co.toUpperCase()}</Text>
            {site ? <Text style={S.bandSite}>{site}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={S.bandNo}>{certificate.number}</Text>
            <Text style={S.bandTyp}>{typeLabel.toUpperCase()}</Text>
          </View>
        </View>

        {/* ── Gold + navy accent stripes ── */}
        <View style={S.goldStripe} />
        <View style={S.navyStripe} />

        {/* ── Gold double frame ── */}
        <View style={S.outerFrame} />
        <View style={S.innerFrame} />

        {/* ── Gold corner ornaments ── */}
        <CornerTL />
        <CornerTR />
        <CornerBL />
        <CornerBR />

        {/* ── Centred body content ── */}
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
            <Text style={S.remark}>
              {`“${certificate.performance_remark}”`}
            </Text>
          ) : null}
        </View>

        {/* ── Footer ── */}
        <View style={S.footer}>
          {/* Left – issue date */}
          <View style={S.signBlock}>
            <View style={S.signLine} />
            <Text style={S.signLabel}>{fmt(certificate.issue_date)}</Text>
            <Text style={S.signSub}>Date of Issue</Text>
          </View>

          {/* Centre – official seal */}
          <Seal number={certificate.number} />

          {/* Right – authorised signatory */}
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
