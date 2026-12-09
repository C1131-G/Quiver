import Link from "next/link";

/** Any address that matches no route. Signed-in users get back to work fast. */
const NotFound = () => (
  <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-8">
    <h1 className="text-3xl font-semibold tracking-tight text-balance">
      Page not found
    </h1>
    <p className="text-muted-foreground text-pretty">
      That address does not match a page in SSAIT_Scorekeeper. Nothing was
      changed.
    </p>
    <Link
      className="text-primary w-fit underline underline-offset-4"
      href="/dashboard"
    >
      Go to Performance
    </Link>
  </main>
);

export default NotFound;
