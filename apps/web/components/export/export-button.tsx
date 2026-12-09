"use client";

import { FilePdfIcon, MicrosoftExcelLogoIcon } from "@phosphor-icons/react";
import { Button } from "@workspace/ui/components/button";
import { useTransition } from "react";
import { toast } from "sonner";

const DEFAULT_LABEL = "Export to Excel";

/** Runs an export and reports how it went; one export at a time. */
export const ExportButton = ({
  disabled = false,
  kind = "excel",
  label,
  onExport,
}: {
  disabled?: boolean;
  kind?: "excel" | "pdf";
  label?: string;
  onExport: () => Promise<void> | void;
}) => {
  const [isPending, startTransition] = useTransition();

  const run = () => {
    if (isPending) {
      return;
    }
    startTransition(async () => {
      try {
        await onExport();
        // The save dialog opens outside the page, so say that it is ready.
        toast.success("Export ready. Choose where to save it.");
      } catch (error) {
        // Failures stay on screen until dismissed: the export produced no
        // file, so the message is the only record of what went wrong.
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not export. Try again.",
          { duration: Number.POSITIVE_INFINITY }
        );
      }
    });
  };

  return (
    <Button disabled={disabled || isPending} onClick={run} variant="outline">
      {kind === "pdf" ? (
        <FilePdfIcon aria-hidden="true" data-icon="inline-start" />
      ) : (
        <MicrosoftExcelLogoIcon aria-hidden="true" data-icon="inline-start" />
      )}
      {isPending
        ? "Exporting…"
        : (label ?? (kind === "pdf" ? "Export PDF" : DEFAULT_LABEL))}
    </Button>
  );
};

/** The same button, inert, while its data loads. */
export const ExportButtonSkeleton = ({
  label = DEFAULT_LABEL,
}: {
  label?: string;
}) => (
  <Button disabled variant="outline">
    <MicrosoftExcelLogoIcon aria-hidden="true" data-icon="inline-start" />
    {label}
  </Button>
);
