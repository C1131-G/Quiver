import type { LegendListRenderItemProps } from "@legendapp/list/react-native";
import { LegendList } from "@legendapp/list/react-native";
import { eq, useLiveQuery } from "@tanstack/react-db";
import { router, Stack } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { Athlete, Distance, SessionTemplate, TargetFace } from "@/db/rows";
import { useScorerDb } from "@/db/scorer-db-context";
import { startSessions } from "@/scoring/actions";
import { openScoring } from "@/scoring/active-session";

import { progressByAthlete } from "./athlete-progress";
import { AthleteRow } from "./athlete-row";
import {
  sessionsFromTemplate,
  startedAthletes,
  timeLabel,
} from "./scheduled-sessions";
import { SessionHomeActions } from "./session-home-actions";

const describeRound = (
  round: SessionTemplate["rounds"][number],
  distances: readonly Distance[],
  faces: readonly TargetFace[]
) => {
  const meters = distances.find((row) => row.id === round.distance_id)?.meters;
  const face = faces.find((row) => row.id === round.target_face_id)?.name;
  const distance =
    meters === undefined ? "athlete's own distance" : `${meters} m`;
  return `${distance} · ${face ?? "athlete's own target face"} · ${round.planned_ends} ends of ${round.arrows_per_end}`;
};

const StartForm = ({ template }: { template: SessionTemplate }) => {
  const { db, userId } = useScorerDb();
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const { data: athletes } = useLiveQuery({
    query: (query) =>
      query
        .from({ athlete: db.athletes })
        .orderBy(({ athlete }) => athlete.full_name, "asc"),
    queryKey: ["athletes", "by-name"],
  });
  const { data: fromTemplate } = useLiveQuery({
    query: (query) =>
      query
        .from({ session: db.sessions })
        .where(({ session }) => eq(session.template_id, template.id))
        .select(({ session }) => ({
          athlete_id: session.athlete_id,
          entry_mode: session.entry_mode,
          id: session.id,
          status: session.status,
          template_id: session.template_id,
        })),
    queryKey: ["sessions", "from-template", template.id],
  });
  const { data: arrowRows } = useLiveQuery({
    query: (query) =>
      query
        .from({ arrow: db.arrows })
        .innerJoin({ end: db.ends }, ({ arrow, end }) =>
          eq(arrow.end_id, end.id)
        )
        .innerJoin({ round: db.rounds }, ({ end, round }) =>
          eq(end.round_id, round.id)
        )
        .innerJoin({ session: db.sessions }, ({ round, session }) =>
          eq(round.session_id, session.id)
        )
        .where(({ session }) => eq(session.template_id, template.id))
        .select(({ arrow, round, session }) => ({
          athlete_id: session.athlete_id,
          round_no: round.round_no,
          status: session.status,
          value: arrow.value,
        })),
    queryKey: ["sessions", "arrows-from-template", template.id],
  });
  const { data: distances } = useLiveQuery({
    query: (query) => query.from({ distance: db.distances }),
    queryKey: ["lookups", "distances"],
  });
  const { data: faces } = useLiveQuery({
    query: (query) => query.from({ face: db.targetFaces }),
    queryKey: ["lookups", "target-faces"],
  });

  const planned = new Set(template.athlete_ids);
  const onPhone = athletes.filter((athlete) => planned.has(athlete.id));
  const missing = planned.size - onPhone.length;
  const started = useMemo(
    () => startedAthletes(fromTemplate, template.id),
    [fromTemplate, template.id]
  );
  const progress = useMemo(
    () =>
      progressByAthlete(
        template,
        arrowRows.filter((row) => row.status !== "cancelled")
      ),
    [arrowRows, template]
  );
  const sessionOf = useMemo(
    () =>
      new Map(
        fromTemplate.flatMap((session) =>
          session.status === "cancelled"
            ? []
            : [[session.athlete_id, session.id] as const]
        )
      ),
    [fromTemplate]
  );
  const handleOpen = useCallback(
    (athleteId: string) => {
      const sessionId = sessionOf.get(athleteId);
      if (sessionId) {
        openScoring(sessionId);
      }
    },
    [sessionOf]
  );
  const picked = onPhone.filter((athlete) => chosen.has(athlete.id));

  const toggle = useCallback((id: string) => {
    setChosen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleStart = async () => {
    setStarting(true);
    setStartError(null);
    try {
      const [first] = await startSessions(
        db,
        sessionsFromTemplate(template, picked, userId)
      );
      // Back to the list first, so leaving the scoring screen returns there.
      router.dismissTo("/");
      if (first) {
        openScoring(first);
      }
    } catch {
      setStartError("Could not save the sessions on this phone. Try again.");
      setStarting(false);
    }
  };

  const extraData = useMemo(
    () => ({ chosen, progress, started }),
    [chosen, progress, started]
  );
  const keyExtractor = useCallback((athlete: Athlete) => athlete.id, []);
  const renderAthlete = useCallback(
    ({ item }: LegendListRenderItemProps<Athlete>) => (
      <AthleteRow
        athlete={item}
        checked={chosen.has(item.id)}
        onOpen={handleOpen}
        onToggle={toggle}
        position={template.athlete_positions?.[item.id]}
        progress={progress.get(item.id)}
        started={started.has(item.id)}
      />
    ),
    [chosen, handleOpen, progress, started, template.athlete_positions, toggle]
  );

  return (
    <LegendList
      contentContainerClassName="gap-2 p-4"
      data={onPhone}
      extraData={extraData}
      keyExtractor={keyExtractor}
      maintainVisibleContentPosition
      recycleItems
      ListFooterComponent={
        <View className="gap-2 pt-4">
          {missing > 0 ? (
            <Text variant="muted">
              {missing === 1
                ? "1 athlete on this plan is not on this phone. Connect to the internet to load them."
                : `${missing} athletes on this plan are not on this phone. Connect to the internet to load them.`}
            </Text>
          ) : null}
          <Button
            aria-busy={starting}
            className="h-12"
            disabled={starting || picked.length === 0}
            onPress={handleStart}
            size="lg"
          >
            <Text>
              {starting
                ? "Starting…"
                : `Start ${picked.length === 1 ? "1 session" : `${picked.length} sessions`}`}
            </Text>
          </Button>
          {startError ? (
            <Text role="alert" variant="error">
              {startError}
            </Text>
          ) : null}
        </View>
      }
      ListHeaderComponent={
        <View className="gap-4 pb-2">
          <View className="border-foreground/10 bg-card border">
            <View className="border-border gap-1 border-b p-4">
              <Text variant="h4">{template.title}</Text>
              <Text variant="muted">
                {[template.session_date, timeLabel(template)]
                  .filter(Boolean)
                  .join(" ")}{" "}
                ·{" "}
                {template.session_type === "competition"
                  ? "Competition"
                  : "Training"}{" "}
                · {template.venue === "indoor" ? "Indoor" : "Outdoor"}
              </Text>
            </View>
            <View className="gap-2 p-4">
              {template.rounds.map((round) => (
                <View className="flex-row gap-3" key={round.round_no}>
                  <Text className="w-16" variant="stat">
                    Round {round.round_no}
                  </Text>
                  <Text className="flex-1" variant="small">
                    {describeRound(round, distances, faces)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <SessionHomeActions sessions={fromTemplate} template={template} />
          <Text variant="section">
            Choose the athletes you are scoring. The format is set by the admin.
            Each athlete gets their own tab.
          </Text>
        </View>
      }
      renderItem={renderAthlete}
    />
  );
};

/** A session an admin scheduled: pick athletes, then score them in tabs. */
export const ScheduledStart = ({ templateId }: { templateId: string }) => {
  const { db } = useScorerDb();
  const { data: found, isLoading } = useLiveQuery({
    query: (query) =>
      query
        .from({ template: db.sessionTemplates })
        .where(({ template }) => eq(template.id, templateId))
        .findOne(),
    queryKey: ["session-templates", "one", templateId],
  });

  return (
    <StyledSafeAreaView className="bg-background flex-1" edges={["bottom"]}>
      <Stack.Screen options={{ title: "Scheduled session" }} />
      {found ? (
        <StartForm template={found} />
      ) : (
        <View className="p-4">
          <Text variant="muted">
            {isLoading
              ? "Loading…"
              : "This scheduled session is no longer on this phone."}
          </Text>
        </View>
      )}
    </StyledSafeAreaView>
  );
};
