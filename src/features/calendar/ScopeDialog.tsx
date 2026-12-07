import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Scope } from "./series";

export interface ScopeRequest {
  action: "edit" | "delete";
  scopes: Scope[];
  resolve: (scope: Scope | null) => void;
}

const scopeLabels: Record<Scope, string> = {
  this: "This event",
  following: "This and following events",
  all: "All events",
};

export function ScopeDialog({
  request,
  onDone,
}: {
  request: ScopeRequest | null;
  onDone: (scope: Scope | null) => void;
}) {
  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && onDone(null)}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        {request && <ScopeForm key={request.scopes.join()} request={request} onDone={onDone} />}
      </DialogContent>
    </Dialog>
  );
}

function ScopeForm({
  request,
  onDone,
}: {
  request: ScopeRequest;
  onDone: (scope: Scope | null) => void;
}) {
  const [scope, setScope] = useState<Scope>(request.scopes[0]);
  const title = request.action === "edit" ? "Edit recurring event" : "Delete recurring event";

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onDone(scope);
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">
          Choose which events in the series this applies to.
        </DialogDescription>
      </DialogHeader>
      <div role="radiogroup" aria-label="Apply to" className="grid gap-2.5">
        {request.scopes.map((value) => (
          <label key={value} className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="radio"
              name="scope"
              value={value}
              checked={scope === value}
              onChange={() => setScope(value)}
              className="size-4 accent-primary"
              autoFocus={value === request.scopes[0]}
            />
            {scopeLabels[value]}
          </label>
        ))}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onDone(null)}>
          Cancel
        </Button>
        <Button type="submit" variant={request.action === "delete" ? "destructive" : "default"}>
          {request.action === "delete" ? "Delete" : "OK"}
        </Button>
      </DialogFooter>
    </form>
  );
}
