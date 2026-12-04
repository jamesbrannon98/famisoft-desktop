import type { LucideIcon } from "lucide-react";
import { CalendarDays, FolderKanban, House, ListTodo, Settings } from "lucide-react";

export interface NavItem {
  label: string;
  /** Route path for the section. The router in router.tsx uses the same paths. */
  path: string;
  icon: LucideIcon;
}

/** Main sections, shown at the top of the sidebar. */
export const mainNav: NavItem[] = [
  { label: "Today", path: "/", icon: House },
  { label: "Calendar", path: "/calendar", icon: CalendarDays },
  { label: "Tasks", path: "/tasks", icon: ListTodo },
  { label: "Projects", path: "/projects", icon: FolderKanban },
];

/** Pinned to the bottom of the sidebar. */
export const settingsNav: NavItem = { label: "Settings", path: "/settings", icon: Settings };
