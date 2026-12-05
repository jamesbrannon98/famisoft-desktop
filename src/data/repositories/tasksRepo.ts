import type { Task } from "../schema";
import { createRepository } from "./createRepository";

export const tasksRepo = createRepository<Task>("tasks");
