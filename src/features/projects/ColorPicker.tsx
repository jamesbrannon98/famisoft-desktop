import { projectColors, type ProjectColor } from "@/data/schema";
import { cn } from "@/lib/utils";
import { projectColorStyles } from "./colors";

interface ColorPickerProps {
  name: string;
  value: ProjectColor;
  onChange: (color: ProjectColor) => void;
}

export function ColorPicker({ name, value, onChange }: ColorPickerProps) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-sm leading-none font-medium">Color</legend>
      <div className="flex flex-wrap gap-2">
        {projectColors.map((color) => {
          const { label, swatch } = projectColorStyles[color];
          return (
            <label
              key={color}
              title={label}
              className={cn(
                "size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-background has-checked:ring-2 has-checked:ring-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring",
                swatch,
              )}
            >
              <input
                type="radio"
                name={name}
                value={color}
                checked={value === color}
                onChange={() => onChange(color)}
                className="sr-only"
                aria-label={label}
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
