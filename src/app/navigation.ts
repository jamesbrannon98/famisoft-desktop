import type { LucideIcon } from "lucide-react";
import { CalendarDays, FolderKanban, House, ListTodo, Settings } from "lucide-react";

export type SectionId = "today" | "calendar" | "tasks" | "projects" | "settings";

export interface NavItem {
  id: SectionId;
  label: string;
  icon: LucideIcon;
}

/** Main sections, shown at the top of the sidebar. */
export const mainNav: NavItem[] = [
  { id: "today", label: "Today", icon: House },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "projects", label: "Projects", icon: FolderKanban },
];

/** Pinned to the bottom of the sidebar. */
export const settingsNav: NavItem = { id: "settings", label: "Settings", icon: Settings };

export const allNav: NavItem[] = [...mainNav, settingsNav];
