/**
 * Where the data file lives. The JSON file adapter is the only implementation today;
 * keeping this interface means the store doesn't care how the text is stored.
 */
export interface StorageAdapter {
  /** The saved text, or null if nothing has been saved yet. */
  load(): Promise<string | null>;
  /** Replaces the saved text. Must never leave a half-written file behind. */
  save(text: string): Promise<void>;
  /** Human-readable location, for messages. */
  describeLocation(): Promise<string>;
}
