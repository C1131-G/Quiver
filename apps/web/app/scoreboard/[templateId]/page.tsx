import type { Metadata } from "next";
import { Suspense } from "react";

import { QueryProvider } from "@/components/query-provider";
import { Scoreboard } from "@/components/scoreboard/scoreboard";
import { ScoreboardSkeleton } from "@/components/scoreboard/scoreboard-skeleton";
import { SectionErrorBoundary } from "@/components/section-error-boundary";

export const metadata: Metadata = { title: "Scoreboard" };

type Params = PageProps<"/scoreboard/[templateId]">["params"];

const ScoreboardContent = async ({ params }: { params: Params }) => {
  const { templateId } = await params;
  return <Scoreboard templateId={templateId} />;
};

// Outside the workspace group: a projector screen has no sidebar or shell.
const Page = ({ params }: PageProps<"/scoreboard/[templateId]">) => (
  <QueryProvider>
    <SectionErrorBoundary title="The scoreboard could not be shown">
      <Suspense fallback={<ScoreboardSkeleton />}>
        <ScoreboardContent params={params} />
      </Suspense>
    </SectionErrorBoundary>
  </QueryProvider>
);

export default Page;
