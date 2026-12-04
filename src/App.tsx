import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { Button } from "@/components/ui/button";

function App() {
  const [version, setVersion] = useState<string | null>(null);
  const [clicks, setClicks] = useState(0);

  useEffect(() => {
    // Confirms the frontend can talk to the Tauri runtime.
    // Outside Tauri (e.g. in tests or a plain browser) this call fails; ignore it.
    getVersion()
      .then(setVersion)
      .catch(() => setVersion(null));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">Hello from Famisoft</h1>
      <p className="text-muted-foreground">
        {version ? `App version ${version}` : "Running outside Tauri"}
      </p>
      <Button onClick={() => setClicks((n) => n + 1)}>
        Clicked {clicks} {clicks === 1 ? "time" : "times"}
      </Button>
    </main>
  );
}

export default App;
