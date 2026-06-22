import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Hr,
  Preview,
} from "@react-email/components";

export function EmailLayout({
  preview,
  children,
}: {
  preview: string;
  children: React.ReactNode;
}) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <Text style={styles.logo}>
              <span style={styles.logoDot} />
              lams / workspace
            </Text>
          </Section>
          {children}
          <Hr style={styles.hr} />
          <Text style={styles.footer}>
            LAMS Workspace · Internal communications only.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: "#fafaf9",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif",
    color: "#0c0a09",
    margin: 0,
    padding: "32px 16px",
  } as const,
  container: {
    maxWidth: "560px",
    margin: "0 auto",
    backgroundColor: "#ffffff",
    borderRadius: "10px",
    border: "1px solid #e7e5e4",
    padding: "32px",
  } as const,
  header: { paddingBottom: "16px" } as const,
  logo: {
    fontFamily: "ui-monospace, SFMono-Regular, monospace",
    fontSize: "13px",
    color: "#44403c",
    letterSpacing: "-0.01em",
    margin: 0,
  } as const,
  logoDot: {
    display: "inline-block",
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    backgroundColor: "#10b981",
    marginRight: "8px",
    verticalAlign: "middle",
  } as const,
  hr: { borderColor: "#e7e5e4", margin: "24px 0 12px" } as const,
  footer: {
    fontFamily: "ui-monospace, SFMono-Regular, monospace",
    fontSize: "11px",
    color: "#78716c",
    margin: 0,
  } as const,
};

export const btn = {
  backgroundColor: "#047857",
  color: "#ffffff",
  padding: "10px 20px",
  borderRadius: "6px",
  textDecoration: "none",
  fontSize: "14px",
  fontWeight: 500,
  display: "inline-block",
  marginTop: "16px",
} as const;

export const h1 = {
  fontSize: "24px",
  lineHeight: 1.3,
  color: "#0c0a09",
  fontWeight: 500,
  margin: "0 0 12px",
  letterSpacing: "-0.01em",
} as const;

export const p = {
  fontSize: "15px",
  lineHeight: 1.6,
  color: "#44403c",
  margin: "0 0 12px",
} as const;
