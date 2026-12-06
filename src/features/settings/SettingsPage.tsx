import { ClearHistoryButton } from "./ClearHistoryButton";
import { CompletedTasksSelector } from "./CompletedTasksSelector";
import { ThemeSelector } from "./ThemeSelector";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section aria-labelledby="appearance-heading" className="mt-8">
        <h2 id="appearance-heading" className="text-lg font-medium">
          Appearance
        </h2>
        <div className="mt-3 flex items-center justify-between gap-6 rounded-lg border p-4">
          <div>
            <div className="font-medium">Theme</div>
            <p className="text-sm text-muted-foreground">
              Choose light or dark, or follow your system setting.
            </p>
          </div>
          <ThemeSelector />
        </div>
      </section>

      <section aria-labelledby="tasks-heading" className="mt-8">
        <h2 id="tasks-heading" className="text-lg font-medium">
          Tasks
        </h2>
        <div className="mt-3 rounded-lg border p-4">
          <div className="font-medium">Hide completed tasks</div>
          <p className="text-sm text-muted-foreground">
            Choose when tasks you've checked off are hidden from the Done column. They aren't
            deleted: you can show them again on the Tasks page.
          </p>
          <div className="mt-4">
            <CompletedTasksSelector />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-6 rounded-lg border p-4">
          <div>
            <div className="font-medium">Clear task history</div>
            <p className="text-sm text-muted-foreground">
              Delete all completed tasks, including hidden ones. Open tasks and tasks in a project
              aren't affected.
            </p>
          </div>
          <ClearHistoryButton />
        </div>
      </section>
    </div>
  );
}
