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
    </div>
  );
}
