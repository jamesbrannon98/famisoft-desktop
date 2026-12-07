import { useCallback, useState } from "react";
import { ScopeDialog, type ScopeRequest } from "./ScopeDialog";
import type { Scope } from "./series";

const allScopes: Scope[] = ["this", "following", "all"];

export function useScopePrompt() {
  const [request, setRequest] = useState<ScopeRequest | null>(null);

  const ask = useCallback(
    (action: ScopeRequest["action"], scopes: Scope[] = allScopes) =>
      new Promise<Scope | null>((resolve) => setRequest({ action, scopes, resolve })),
    [],
  );

  const prompt = (
    <ScopeDialog
      request={request}
      onDone={(scope) => {
        request?.resolve(scope);
        setRequest(null);
      }}
    />
  );

  return { prompt, ask };
}

export type AskScope = ReturnType<typeof useScopePrompt>["ask"];
