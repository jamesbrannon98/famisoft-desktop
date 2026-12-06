import { createContext } from "react";
import type { Project } from "@/data/schema";

export interface ProjectLabelsValue {
  /** Every project (archived included), for looking up a task's project. */
  projectsById: Map<string, Project>;
  /** While the board is filtered to this project, its label is left off (every row has it). */
  hideFor?: string;
}

/** What task rows need to show project labels. Provided by the board. */
export const ProjectLabelsContext = createContext<ProjectLabelsValue>({
  projectsById: new Map(),
});
