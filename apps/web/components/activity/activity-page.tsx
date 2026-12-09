"use client";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { useDeferredValue, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { downloadCsv, toCsv } from "@/lib/export/csv";

import {
  ACTIVITY_EVENTS,
  activityCsvRows,
  CSV_HEADER,
  describeActivity,
  EVENT_LABELS,
} from "./activity-rows";
import type { ActivityFilters } from "./use-activity";
import { NO_FILTERS, useActivity } from "./use-activity";

const FILTER_CLASS = "h-9 w-40";

export const ActivityPage = () => {
  const [filters, setFilters] = useState<ActivityFilters>(NO_FILTERS);
  const deferred = useDeferredValue(filters);
  const { data, error, isLoading } = useActivity(deferred);
  const change = (patch: Partial<ActivityFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch }));

  return (
    <>
      <PageHeader
        action={
          <Button
            disabled={!data?.length}
            onClick={() =>
              data &&
              downloadCsv(
                "activity-log",
                toCsv(CSV_HEADER, activityCsvRows(data))
              )
            }
            variant="outline"
          >
            Export CSV
          </Button>
        }
        description="Sign-ins, wrong passwords, lockouts, password changes and score corrections, newest first."
        title="Activity"
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          aria-label="User ID"
          className={FILTER_CLASS}
          onChange={(event) => change({ user: event.target.value })}
          placeholder="User ID"
          value={filters.user}
        />
        <Input
          aria-label="Device"
          className={FILTER_CLASS}
          onChange={(event) => change({ device: event.target.value })}
          placeholder="Device"
          value={filters.device}
        />
        <select
          aria-label="Event"
          className="border-input h-9 border bg-transparent px-2 text-sm"
          onChange={(event) =>
            change({
              event:
                ACTIVITY_EVENTS.find((name) => name === event.target.value) ??
                "all",
            })
          }
          value={filters.event}
        >
          <option value="all">All events</option>
          {ACTIVITY_EVENTS.map((name) => (
            <option key={name} value={name}>
              {EVENT_LABELS[name]}
            </option>
          ))}
        </select>
        <Input
          aria-label="From date"
          className={FILTER_CLASS}
          onChange={(event) => change({ from: event.target.value })}
          type="date"
          value={filters.from}
        />
        <Input
          aria-label="To date"
          className={FILTER_CLASS}
          onChange={(event) => change({ to: event.target.value })}
          type="date"
          value={filters.to}
        />
      </div>
      {error ? <p role="alert">{error.message}</p> : null}
      {isLoading ? <Skeleton className="h-24 w-full" /> : null}
      {data?.length === 0 ? (
        <p className="text-muted-foreground text-sm">No activity matches.</p>
      ) : null}
      {data?.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>User ID</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Device</TableHead>
              <TableHead>Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const at = new Date(row.at);
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="tabular-nums">
                      {at.toLocaleDateString("en-CA")}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums">
                      {at.toLocaleTimeString("en-GB")}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono">{row.login_id}</span>
                  </TableCell>
                  <TableCell>{EVENT_LABELS[row.event]}</TableCell>
                  <TableCell>
                    <span className="font-mono">{row.device_id}</span>
                  </TableCell>
                  <TableCell>{describeActivity(row)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : null}
    </>
  );
};
