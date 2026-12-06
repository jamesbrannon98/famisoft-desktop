import type { ProjectColor } from "@/data/schema";

export const projectColorStyles: Record<ProjectColor, { label: string; swatch: string }> = {
  blue: { label: "Blue", swatch: "bg-blue-500" },
  teal: { label: "Teal", swatch: "bg-teal-500" },
  green: { label: "Green", swatch: "bg-green-600" },
  amber: { label: "Amber", swatch: "bg-amber-500" },
  orange: { label: "Orange", swatch: "bg-orange-500" },
  red: { label: "Red", swatch: "bg-red-500" },
  pink: { label: "Pink", swatch: "bg-pink-500" },
  violet: { label: "Violet", swatch: "bg-violet-500" },
  slate: { label: "Slate", swatch: "bg-slate-500" },
};
