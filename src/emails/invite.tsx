import { Section, Heading, Text, Link } from "@react-email/components";
import { EmailLayout, btn, h1, p } from "./_layout";

export function InviteEmail({
  magicLink,
  invitedBy,
}: {
  magicLink: string;
  invitedBy?: string;
}) {
  return (
    <EmailLayout preview="You've been invited to the IGLP workspace">
      <Heading style={h1}>Welcome to the workspace.</Heading>
      <Text style={p}>
        {invitedBy ? `${invitedBy} added you to IGLP's internal workspace.` : "You've been added to IGLP's internal workspace."}
        {" "}
        Click the button below to set up your profile and get started.
      </Text>
      <Section>
        <Link href={magicLink} style={btn}>Accept invite →</Link>
      </Section>
      <Text style={{ ...p, marginTop: "20px", fontSize: "13px", color: "#78716c" }}>
        This link expires in 24 hours. If you didn't expect this email, you can ignore it.
      </Text>
    </EmailLayout>
  );
}
