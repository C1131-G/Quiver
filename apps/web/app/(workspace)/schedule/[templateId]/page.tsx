import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionErrorBoundary } from "@/components/section-error-boundary";
import {
  TemplateResults,
  TemplateResultsSkeleton,
} from "@/components/templates/template-results";

export const metadata: Metadata = {
  title: "Scheduled session",
};

type Params = PageProps<"/schedule/[templateId]">["params"];

const ResultsContent = async ({ params }: { params: Params }) => {
  const { templateId } = await params;
  return <TemplateResults templateId={templateId} />;
};

// The id only resolves per request, so the body waits inside the boundary.
const Page = ({ params }: PageProps<"/schedule/[templateId]">) => (
  <SectionErrorBoundary title="These results could not be shown">
    <Suspense fallback={<TemplateResultsSkeleton />}>
      <ResultsContent params={params} />
    </Suspense>
  </SectionErrorBoundary>
);

export default Page;
