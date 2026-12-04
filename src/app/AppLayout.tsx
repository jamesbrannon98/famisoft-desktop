import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { allNav, type SectionId } from "./navigation";

/**
 * Main window layout: sidebar on the left, content area on the right.
 * The active section is local state for now; routing replaces it later in Step 1.
 */
export function AppLayout() {
  const [active, setActive] = useState<SectionId>("today");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const section = allNav.find((item) => item.id === active)!;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        active={active}
        onSelect={setActive}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-8 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">{section.label}</h1>
          <p className="mt-2 text-muted-foreground">This section is coming soon.</p>
        </div>
      </main>
    </div>
  );
}
