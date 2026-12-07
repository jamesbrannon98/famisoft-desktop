import type { CalendarEvent } from "../schema";
import { createRepository } from "./createRepository";

export const eventsRepo = createRepository<CalendarEvent>("events");
