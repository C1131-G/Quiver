import { Skeleton } from "@workspace/ui/components/skeleton";

const PLACEHOLDER_ROWS = ["first", "second", "third", "fourth"];

export const ScoreboardSkeleton = () => (
  <main
    aria-busy="true"
    className="dark bg-background text-foreground min-h-screen p-8 md:p-12"
  >
    <span className="sr-only">Loading scoreboard</span>
    <Skeleton className="mb-3 h-12 w-96 max-w-full" />
    <Skeleton className="mb-10 h-7 w-64" />
    {PLACEHOLDER_ROWS.map((row) => (
      <Skeleton className="mb-2 h-14 w-full" key={row} />
    ))}
  </main>
);
