"use client";

import { CornersOutIcon } from "@phosphor-icons/react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import type { ReactNode } from "react";

import { useAthletes } from "@/components/athletes/use-athletes";
import { ExportButton } from "@/components/export/export-button";
import {
  SESSION_TYPE_LABELS,
  VENUE_LABELS,
} from "@/components/sessions/session-labels";
import { useTemplates } from "@/components/templates/use-templates";
import { formatDayDate } from "@/lib/format";
import type { LiveStatus } from "@/lib/supabase/subscribe-to-changes";

import { buildBoard } from "./board";
import {
  exportRankingCsv,
  exportRankingExcel,
  exportRankingPdf,
} from "./ranking-export";
import { ScoreboardSkeleton } from "./scoreboard-skeleton";
import { ScoreboardTable } from "./scoreboard-table";
import { useScoreboardScores } from "./use-scoreboard";

const STATUS_LABELS: Record<LiveStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  paused: "Reconnecting",
};

const toggleFullScreen = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();

const Screen = ({ children }: { children: ReactNode }) => (
  <main className="dark bg-background text-foreground min-h-screen p-8 md:p-12">
    {children}
  </main>
);

export const Scoreboard = ({ templateId }: { templateId: string }) => {
  const templates = useTemplates();
  const athletes = useAthletes();
  const { scores, status } = useScoreboardScores(templateId);
  const queries = [templates, athletes, scores];

  // A failed refresh keeps the last standings on screen.
  if (!(templates.data && athletes.data && scores.data)) {
    const error = queries.find((query) => query.error)?.error;
    return error ? (
      <Screen>
        <p role="alert">{error.message}</p>
      </Screen>
    ) : (
      <ScoreboardSkeleton />
    );
  }
  const template = templates.data.find((row) => row.id === templateId);
  if (!template) {
    return (
      <Screen>
        <p>This scheduled session no longer exists.</p>
      </Screen>
    );
  }
  const categories = buildBoard({
    athleteIds: template.athletes.map((row) => row.athlete_id),
    athletes: athletes.data,
    rounds: template.rounds,
    sessionCount: template.session_count,
    sessions: scores.data.sessions,
    summaries: scores.data.summaries,
  });

  return (
    <Screen>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-5xl font-bold">{template.title}</h1>
          <p className="text-muted-foreground mt-2 text-xl">
            {formatDayDate(template.session_date)} ·{" "}
            {SESSION_TYPE_LABELS[template.session_type]} ·{" "}
            {VENUE_LABELS[template.venue]}
          </p>
        </div>
        <div className="flex items-center gap-6">
          <output className="flex items-center gap-2 text-lg">
            <span
              aria-hidden="true"
              className={cn(
                "border-foreground size-3 border",
                status === "live" && "bg-foreground"
              )}
            />
            {STATUS_LABELS[status]}
          </output>
          <ExportButton
            kind="pdf"
            label="Ranking PDF"
            onExport={() => exportRankingPdf(template.title, categories)}
          />
          <ExportButton
            label="Ranking CSV"
            onExport={() => exportRankingCsv(template.title, categories)}
          />
          <ExportButton
            label="Ranking Excel"
            onExport={() => exportRankingExcel(template.title, categories)}
          />
          <Button onClick={toggleFullScreen} variant="outline">
            <CornersOutIcon aria-hidden="true" data-icon="inline-start" />
            Full screen
          </Button>
        </div>
      </header>
      {categories.length === 0 ? (
        <p>No athletes on this scheduled session.</p>
      ) : (
        categories.map((group) => (
          <ScoreboardTable key={group.category} {...group} />
        ))
      )}
    </Screen>
  );
};
