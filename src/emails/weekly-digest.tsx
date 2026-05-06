import { Section, Heading, Text, Link, Hr } from "@react-email/components";
import { EmailLayout, btn, h1, p } from "./_layout";

type TaskLine = { title: string; status: string; dueDate?: string | null };

export function WeeklyDigestEmail({
  recipientName,
  weekLabel,
  totalMinutes,
  openTasks,
  completedTasks,
  link,
}: {
  recipientName?: string | null;
  weekLabel: string;
  totalMinutes: number;
  openTasks: TaskLine[];
  completedTasks: number;
  link: string;
}) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const hoursStr = h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;

  return (
    <EmailLayout preview={`Your week · ${hoursStr} · ${openTasks.length} tasks open`}>
      <Heading style={h1}>Week of {weekLabel}{recipientName ? `, ${recipientName.split(" ")[0]}` : ""}.</Heading>
      <Text style={p}>Here&apos;s where things stand.</Text>

      <Section style={{ backgroundColor: "#f5f5f4", borderRadius: "8px", padding: "16px", margin: "16px 0" }}>
        <Text style={{ ...p, margin: 0, fontSize: "13px", color: "#78716c", fontFamily: "ui-monospace" }}>
          HOURS LOGGED
        </Text>
        <Text style={{ ...p, margin: "4px 0 0", fontSize: "22px", color: "#0c0a09", fontWeight: 500 }}>
          {hoursStr}
        </Text>
      </Section>

      <Hr style={{ borderColor: "#e7e5e4", margin: "16px 0" }} />

      <Text style={{ ...p, fontWeight: 500, color: "#0c0a09" }}>
        {openTasks.length} open · {completedTasks} completed
      </Text>
      {openTasks.slice(0, 8).map((t, i) => (
        <Text
          key={i}
          style={{ ...p, fontSize: "14px", margin: "4px 0", color: "#44403c" }}
        >
          · {t.title}
          {t.dueDate ? <span style={{ fontFamily: "ui-monospace", fontSize: "12px", color: "#78716c" }}> · {t.dueDate}</span> : null}
        </Text>
      ))}

      <Section>
        <Link href={link} style={btn}>Open workspace →</Link>
      </Section>
    </EmailLayout>
  );
}
