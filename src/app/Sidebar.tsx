import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { mainNav, settingsNav, type NavItem, type SectionId } from "./navigation";

interface SidebarProps {
  active: SectionId;
  onSelect: (id: SectionId) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function Sidebar({ active, onSelect, collapsed, onToggleCollapsed }: SidebarProps) {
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
          <SidebarLink
            key={item.id}
            item={item}
            active={item.id === active}
            collapsed={collapsed}
            onSelect={onSelect}
          />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-sidebar-border p-3">
        <SidebarLink
          item={settingsNav}
          active={settingsNav.id === active}
          collapsed={collapsed}
          onSelect={onSelect}
        />
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          title={toggleLabel}
          className={cn(
            "flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm whitespace-nowrap text-sidebar-foreground/80 transition-colors outline-none",
            "hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          )}
        >
          <ToggleIcon className="size-4 shrink-0" aria-hidden />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}

interface SidebarLinkProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onSelect: (id: SectionId) => void;
}

function SidebarLink({ item, active, collapsed, onSelect }: SidebarLinkProps) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      // When collapsed only the icon shows, so give the button its name and a hover tooltip.
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      onClick={() => onSelect(item.id)}
      className={cn(
        // Fixed height: without it the row shrinks when the label hides, shifting icons below it.
        "flex h-9 w-full items-center gap-3 rounded-md px-3 text-left text-sm whitespace-nowrap transition-colors outline-none",
        "focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {!collapsed && item.label}
    </button>
  );
}
