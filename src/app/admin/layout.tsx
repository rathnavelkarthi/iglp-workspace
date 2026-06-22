import { requireAdmin } from "@/lib/auth/session";
import { WorkspaceShell } from "@/components/workspace-shell";
import { ChatDock } from "@/components/chat-dock/chat-dock";
import {
  LayoutDashboard,
  Users,
  Clock3,
  ListChecks,
  FolderUp,
  Search,
  Image,
  Receipt,
  MessageSquare,
  Building2,
  FileText,
  Award,
  CalendarDays,
  Package,
  BookOpen,
} from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireAdmin();

  return (
    <WorkspaceShell
      profile={profile}
      title="Admin"
      nav={[
        {
          href: "/admin",
          label: "Dashboard",
          icon: <LayoutDashboard className="size-4" />,
        },
        {
          href: "/admin/team",
          label: "Team",
          icon: <Users className="size-4" />,
        },
        {
          href: "/admin/clients",
          label: "Clients",
          icon: <Building2 className="size-4" />,
        },
        {
          href: "/admin/documents",
          label: "Documents",
          icon: <FileText className="size-4" />,
        },
        {
          href: "/admin/certificates",
          label: "Certificates",
          icon: <Award className="size-4" />,
        },
        {
          href: "/admin/attendance",
          label: "Attendance",
          icon: <Clock3 className="size-4" />,
        },
        {
          href: "/admin/tasks",
          label: "Tasks",
          icon: <ListChecks className="size-4" />,
        },
        {
          href: "/admin/journal",
          label: "Journal",
          icon: <BookOpen className="size-4" />,
        },
        {
          href: "/admin/chat",
          label: "Chat",
          icon: <MessageSquare className="size-4" />,
        },
        {
          href: "/admin/files",
          label: "Files",
          icon: <FolderUp className="size-4" />,
        },
        {
          href: "/admin/research",
          label: "Research",
          icon: <Search className="size-4" />,
        },
        {
          href: "/admin/media",
          label: "Media",
          icon: <Image className="size-4" />,
        },
        {
          href: "/admin/expenses",
          label: "Expenses",
          icon: <Receipt className="size-4" />,
        },
        {
          href: "/admin/calendar",
          label: "Calendar",
          icon: <CalendarDays className="size-4" />,
        },
        {
          href: "/admin/products",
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
