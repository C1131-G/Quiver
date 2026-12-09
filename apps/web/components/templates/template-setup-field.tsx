"use client";

import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";

import type { AthleteRow, Lookups } from "@/components/athletes/use-athletes";
import { FilterSelect } from "@/components/filters/filter-select";
import { useAccounts } from "@/components/scorers/use-scorers";

import { ATHLETE_OWN } from "./template-form";
import type { TemplateDraft } from "./template-form";

const MODE_ITEMS = [
  { label: "Coach chooses", value: "coach_chooses" },
  { label: "Round-wise only", value: "round_wise" },
  { label: "Session-wise only", value: "session_wise" },
];

const ORDER_ITEMS = [
  { label: "Sort high to low", value: "sorted" },
  { label: "Keep as entered", value: "as_entered" },
];

/** Time, bow, mode and order: what the coach reads, fixed by the admin. */
export const TemplateSetupField = ({
  draft,
  lookups,
  onChange,
}: {
  draft: TemplateDraft;
  lookups: Lookups;
  onChange: <TKey extends keyof TemplateDraft>(
    key: TKey,
    value: TemplateDraft[TKey]
  ) => void;
}) => {
  const bowItems = [
    { label: "Each athlete's own", value: ATHLETE_OWN },
    ...lookups.events.map((event) => ({
      label: event.name,
      value: String(event.id),
    })),
  ];
  return (
    <FieldSet>
      <FieldLegend variant="label">Setup</FieldLegend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="template-start-time">Start time</FieldLabel>
          <Input
            id="template-start-time"
            onChange={(event) => onChange("startTime", event.target.value)}
            type="time"
            value={draft.startTime}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="template-session-count">Sessions</FieldLabel>
          <Input
            id="template-session-count"
            min={1}
            onChange={(event) =>
              onChange("sessionCount", Number(event.target.value))
            }
            type="number"
            value={draft.sessionCount}
          />
        </Field>
        <Field>
          <FieldLabel>Bow type</FieldLabel>
          <FilterSelect
            className="w-full"
            items={bowItems}
            label="Bow type"
            onChange={(value) => onChange("eventId", value)}
            value={draft.eventId}
          />
        </Field>
        <Field>
          <FieldLabel>Entry mode</FieldLabel>
          <FilterSelect
            className="w-full"
            items={MODE_ITEMS}
            label="Allowed entry mode"
            onChange={(value) => {
              const mode = MODE_ITEMS.find((item) => item.value === value);
              if (mode) {
                onChange(
                  "submissionMode",
                  mode.value === "round_wise" || mode.value === "session_wise"
                    ? mode.value
                    : "coach_chooses"
                );
              }
            }}
            value={draft.submissionMode}
          />
        </Field>
        <Field>
          <FieldLabel>Arrow order</FieldLabel>
          <FilterSelect
            className="w-full"
            items={ORDER_ITEMS}
            label="Arrow order"
            onChange={(value) =>
              onChange("arrowOrder", value === "as_entered" ? value : "sorted")
            }
            value={draft.arrowOrder}
          />
        </Field>
      </div>
    </FieldSet>
  );
};

/** Active coaches who can be given the session. */
export const TemplateCoachesField = ({
  onChange,
  selected,
}: {
  onChange: (coachIds: string[]) => void;
  selected: string[];
}) => {
  const { data: accounts = [] } = useAccounts();
  const assigned = new Set(selected);
  const coaches = accounts.filter(
    (account) =>
      account.role === "scorer" &&
      (account.is_active || assigned.has(account.id))
  );
  const toggle = (id: string, checked: boolean) =>
    onChange(
      checked ? [...selected, id] : selected.filter((other) => other !== id)
    );
  return (
    <FieldSet>
      <FieldLegend variant="label">
        Coaches ({selected.length} assigned)
      </FieldLegend>
      <ul className="border-border flex max-h-40 flex-col overflow-y-auto border">
        {coaches.map((coach) => (
          <li key={coach.id}>
            <label className="hover:bg-muted flex cursor-pointer items-center gap-3 px-3 py-2 text-xs">
              <Checkbox
                checked={assigned.has(coach.id)}
                onCheckedChange={(checked) => toggle(coach.id, checked)}
              />
              <span className="flex-1 font-medium">{coach.full_name}</span>
              <span className="text-muted-foreground font-mono">
                {coach.login_id}
              </span>
            </label>
          </li>
        ))}
        {coaches.length === 0 ? (
          <li className="text-muted-foreground px-3 py-4 text-center text-xs">
            No coaches yet. Add one under Coaches.
          </li>
        ) : null}
      </ul>
    </FieldSet>
  );
};

/** One target position (5A, 5B…) per chosen athlete. */
export const TemplatePositionsField = ({
  athletes,
  onChange,
  positions,
  selected,
}: {
  athletes: AthleteRow[];
  onChange: (positions: Record<string, string>) => void;
  positions: Record<string, string>;
  selected: string[];
}) => {
  const planned = new Set(selected);
  const chosen = athletes.filter((athlete) => planned.has(athlete.id));
  if (chosen.length === 0) {
    return null;
  }
  return (
    <FieldSet>
      <FieldLegend variant="label">Target positions</FieldLegend>
      <ul className="grid gap-2 sm:grid-cols-2">
        {chosen.map((athlete) => (
          <li className="flex items-center gap-2 text-xs" key={athlete.id}>
            <label className="flex-1 truncate" htmlFor={`pos-${athlete.id}`}>
              {athlete.full_name}
            </label>
            <Input
              className="w-20"
              id={`pos-${athlete.id}`}
              maxLength={4}
              onChange={(event) =>
                onChange({ ...positions, [athlete.id]: event.target.value })
              }
              placeholder="5A"
              value={positions[athlete.id] ?? ""}
            />
          </li>
        ))}
      </ul>
    </FieldSet>
  );
};
