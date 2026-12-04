import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { mainNav, settingsNav, type NavItem } from "./navigation";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed }: SidebarProps) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        // Padding and alignment are the same in both states, so icons never move.
        // Collapsed width 64px = 24px (section + row padding) + 16px icon + 24px on the right,
        // which centers the icons in the rail.
        collapsed ? "w-16" : "w-56",
      )}
    >
      {/* Fixed height so the links below don't shift when the title hides. */}
      <div className="flex h-14 shrink-0 items-center px-5">
        {!collapsed && <span className="text-lg font-semibold tracking-tight">Famisoft</span>}
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3">
        {mainNav.map((item) => (
          <SidebarLink key={item.path} item={item} collapsed={collapsed} />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-sidebar-border p-3">
        <SidebarLink item={settingsNav} collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          title={toggleLabel}
          className={cn(rowClass, inactiveClass)}
        >
          <ToggleIcon className="size-4 shrink-0" aria-hidden />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}

// Fixed height (h-9): without it a row shrinks when its label hides, shifting the icons below it.
const rowClass =
  "flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";
const activeClass = "bg-sidebar-accent font-medium text-sidebar-accent-foreground";
const inactiveClass =
  "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground";

interface SidebarLinkProps {
  item: NavItem;
  collapsed: boolean;
}

function SidebarLink({ item, collapsed }: SidebarLinkProps) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      // "/" would otherwise count as active on every page.
      end={item.path === "/"}
      // When collapsed only the icon shows, so give the link its name and a hover tooltip.
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) => cn(rowClass, isActive ? activeClass : inactiveClass)}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {!collapsed && item.label}
    </NavLink>
  );
}
