import type { ReactNode } from "react";
import { useDataStatus } from "@/data/persistence";

/**
 * Shows the app once the data file has loaded. If it can't be loaded, shows why instead,
 * and the app saves nothing, so the file is left exactly as it was.
 */
export function DataGate({ children }: { children: ReactNode }) {
  const { status, loadError, saveError } = useDataStatus();

  // Loading a local file takes a moment; show nothing rather than flash a spinner.
  if (status === "loading") return null;

  if (status === "error") {
    return (
      <div className="flex h-screen items-center justify-center p-8">
        <div className="max-w-xl">
          <h1 className="text-xl font-semibold">Your data couldn't be loaded</h1>
          <p className="mt-3 text-sm whitespace-pre-wrap text-muted-foreground">{loadError}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            The file hasn't been changed. Fix or move it, then restart Famisoft.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      {saveError && (
        <div
          role="alert"
          className="fixed right-4 bottom-4 max-w-md rounded-lg border border-destructive/40 bg-background p-3 text-sm text-destructive"
        >
          {saveError}
        </div>
      )}
    </>
  );
}
