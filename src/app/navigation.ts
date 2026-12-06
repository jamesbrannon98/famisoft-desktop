import type { LucideIcon } from "lucide-react";
import { CalendarDays, House, ListTodo, Settings } from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const mainNav: NavItem[] = [
  { label: "Today", path: "/", icon: House },
  { label: "Calendar", path: "/calendar", icon: CalendarDays },
  { label: "Tasks", path: "/tasks", icon: ListTodo },
];

export const settingsNav: NavItem = { label: "Settings", path: "/settings", icon: Settings };
