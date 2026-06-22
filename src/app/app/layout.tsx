import { requireUser } from "@/lib/auth/session";
import { WorkspaceShell } from "@/components/workspace-shell";
import { ChatDock } from "@/components/chat-dock/chat-dock";
import {
  Clock3,
  ListChecks,
  FolderUp,
  User,
  Search,
  Image,
  Receipt,
  MessageSquare,
  CalendarDays,
  Package,
  BookOpen,
} from "lucide-react";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireUser();

  return (
    <WorkspaceShell
      profile={profile}
      title="My workspace"
      nav={[
        { href: "/app", label: "Overview", icon: <User className="size-4" /> },
        {
          href: "/app/attendance",
          label: "Attendance",
          icon: <Clock3 className="size-4" />,
        },
        {
          href: "/app/tasks",
          label: "Tasks",
          icon: <ListChecks className="size-4" />,
        },
        {
          href: "/app/journal",
          label: "Journal",
          icon: <BookOpen className="size-4" />,
        },
        {
          href: "/app/chat",
          label: "Chat",
          icon: <MessageSquare className="size-4" />,
        },
        {
          href: "/app/files",
          label: "Files",
          icon: <FolderUp className="size-4" />,
        },
        {
          href: "/app/research",
          label: "Research",
          icon: <Search className="size-4" />,
        },
        {
          href: "/app/media",
          label: "Media",
          icon: <Image className="size-4" />,
        },
        {
          href: "/app/expenses",
          label: "Expenses",
          icon: <Receipt className="size-4" />,
        },
        {
          href: "/app/calendar",
          label: "Calendar",
          icon: <CalendarDays className="size-4" />,
        },
        {
          href: "/app/products",
          label: "Products",
          icon: <Package className="size-4" />,
        },
      ]}
    >
      {children}
      <ChatDock
        viewerId={profile.id}
        viewerName={profile.full_name ?? profile.email}
        viewerRole={profile.role}
      />
    </WorkspaceShell>
  );
}
