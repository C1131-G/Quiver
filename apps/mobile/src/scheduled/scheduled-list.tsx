import { useLiveQuery } from "@tanstack/react-db";
import { withWeekday } from "@workspace/shared/weekday";
import { router } from "expo-router";
import { View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ListRow } from "@/components/list-row";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { useScorerDb } from "@/db/scorer-db-context";
import { today } from "@/lib/today";

import type { TemplateCard } from "./scheduled-sessions";
import {
  groupTemplates,
  distanceLabel,
  roundsLabel,
  STATUS_LABELS,
  timeLabel,
} from "./scheduled-sessions";

const SESSION_TYPE_LABELS = {
  competition: "Competition",
  training: "Training",
} as const;

const GROUPS = [
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
] as const;

const athleteCount = (count: number) =>
  count === 1 ? "1 athlete" : `${count} athletes`;

const SessionCard = ({
  card,
  distances,
}: {
  card: TemplateCard;
  distances: readonly { id: number; meters: number }[];
}) => {
  const { status, template } = card;
  const when = [withWeekday(template.session_date), timeLabel(template)]
    .filter(Boolean)
    .join(" · ");
  return (
    <ListRow
      aria-label={`${template.title}, ${when}, ${STATUS_LABELS[status]}`}
      onPress={() =>
        router.push({
          params: { templateId: template.id },
          pathname: "/scheduled/[templateId]",
        })
      }
    >
      <View className="flex-1 gap-1.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1" numberOfLines={1} variant="large">
            {template.title}
          </Text>
          <Badge variant={status === "in_progress" ? "default" : "secondary"}>
            <Text>{STATUS_LABELS[status]}</Text>
          </Badge>
        </View>
        <Text numberOfLines={1} variant="muted">
          {when}
        </Text>
        <Text numberOfLines={1} variant="muted">
          {[
            SESSION_TYPE_LABELS[template.session_type],
            distanceLabel(template, distances),
            roundsLabel(template),
            athleteCount(template.athlete_ids.length),
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>
    </ListRow>
  );
};

/** The coach's sessions, grouped Today, Upcoming and Completed. */
export const ScheduledList = () => {
  const { db } = useScorerDb();
  const { data: templates } = useLiveQuery({
    query: (query) => query.from({ template: db.sessionTemplates }),
    queryKey: ["session-templates", "all"],
  });
  const { data: sessions } = useLiveQuery({
    query: (query) => query.from({ session: db.sessions }),
    queryKey: ["sessions", "by-template"],
  });
  const { data: distances } = useLiveQuery({
    query: (query) => query.from({ distance: db.distances }),
    queryKey: ["lookups", "distances"],
  });

  if (templates.length === 0) {
    return (
      <EmptyState>
        Nothing assigned to you yet. Ask an admin to assign you a session; it
        appears here.
      </EmptyState>
    );
  }

  const groups = groupTemplates(templates, sessions, today());
  return (
    <View className="gap-4">
      {GROUPS.map(({ key, label }) =>
        groups[key].length === 0 ? null : (
          <View className="gap-2" key={key}>
            <Text aria-level={2} role="heading" variant="section">
              {label}
            </Text>
            {groups[key].map((card) => (
              <SessionCard
                card={card}
                distances={distances}
                key={card.template.id}
              />
            ))}
          </View>
        )
      )}
    </View>
  );
};
