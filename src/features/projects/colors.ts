import type { ProjectColor } from "@/data/schema";

export const projectColorStyles: Record<
  ProjectColor,
  { label: string; swatch: string; hex: string }
> = {
  blue: { label: "Blue", swatch: "bg-blue-500", hex: "#3b82f6" },
  teal: { label: "Teal", swatch: "bg-teal-500", hex: "#14b8a6" },
  green: { label: "Green", swatch: "bg-green-600", hex: "#16a34a" },
  amber: { label: "Amber", swatch: "bg-amber-500", hex: "#f59e0b" },
  orange: { label: "Orange", swatch: "bg-orange-500", hex: "#f97316" },
  red: { label: "Red", swatch: "bg-red-500", hex: "#ef4444" },
  pink: { label: "Pink", swatch: "bg-pink-500", hex: "#ec4899" },
  violet: { label: "Violet", swatch: "bg-violet-500", hex: "#8b5cf6" },
  slate: { label: "Slate", swatch: "bg-slate-500", hex: "#64748b" },
};
