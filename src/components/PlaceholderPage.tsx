interface PlaceholderPageProps {
  title: string;
}

/** Temporary page for a module that hasn't been built yet. */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-8 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">This section is coming soon.</p>
    </div>
  );
}
