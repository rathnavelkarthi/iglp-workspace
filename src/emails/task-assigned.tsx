import { Section, Heading, Text, Link } from "@react-email/components";
import { EmailLayout, btn, h1, p } from "./_layout";

export function TaskAssignedEmail({
  recipientName,
  taskTitle,
  taskDescription,
  dueDate,
  link,
}: {
  recipientName?: string | null;
  taskTitle: string;
  taskDescription?: string | null;
  dueDate?: string | null;
  link: string;
}) {
  return (
    <EmailLayout preview={`New task: ${taskTitle}`}>
      <Heading style={h1}>New task for you{recipientName ? `, ${recipientName.split(" ")[0]}` : ""}.</Heading>
      <Text style={p}>
        <strong style={{ color: "#0c0a09" }}>{taskTitle}</strong>
        {dueDate ? <> · due <span style={{ fontFamily: "ui-monospace", fontSize: "13px" }}>{dueDate}</span></> : null}
      </Text>
      {taskDescription ? (
        <Text style={{ ...p, fontSize: "14px", color: "#44403c", borderLeft: "3px solid #d1fae5", paddingLeft: "12px" }}>
          {taskDescription.slice(0, 400)}
          {taskDescription.length > 400 ? "…" : ""}
        </Text>
      ) : null}
      <Section>
        <Link href={link} style={btn}>Open task →</Link>
      </Section>
    </EmailLayout>
  );
}
