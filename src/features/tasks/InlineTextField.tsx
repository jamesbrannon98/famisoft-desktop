import type { ComponentProps } from "react";
import { cn } from "cn";

/** Size and spacing of a row's title area. Shared so editing never shifts the row. */
export const TITLE_LAYOUT = "flex min-w-0 flex-1 items-center gap-3 rounded-md px-1 py-2.5";

interface InlineTextFieldProps extends Omit<ComponentProps<"input">, "className"> {
  /** Shown on the right, e.g. "Enter to save · Esc to cancel". */
  hint: string;
}

/**
 * A text box that takes the place of a row's title while it's being typed in: renaming a task
 * or adding a new one. Styled like a text field (solid background, coloured outline) so it's
 * obvious you're editing. The outline is a ring, so the row doesn't change size.
 */
export function InlineTextField({ hint, ...inputProps }: InlineTextFieldProps) {
  return (
    <div
      className={cn(TITLE_LAYOUT, "bg-background ring-2 ring-ring")}
      // Pressing anywhere in the field mustn't start dragging the row...
      onPointerDown={(e) => e.stopPropagation()}
      // ...and clicking beside the text (e.g. on the hint) keeps editing instead of leaving.
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget.querySelector("input")) e.preventDefault();
      }}
    >
      <input
        {...inputProps}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
      />
      <span className="shrink-0 text-xs text-muted-foreground" aria-hidden="true">
        {hint}
      </span>
    </div>
  );
}
