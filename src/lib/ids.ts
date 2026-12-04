import { v7 as uuidv7 } from "uuid";

/** A new record id: a UUID v7, which sorts by creation time and is safe to generate offline. */
export function newId(): string {
  return uuidv7();
}
