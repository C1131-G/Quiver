"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import { loadError } from "@/lib/supabase/load-error";

import type { ActivityEvent } from "./activity-rows";
import { activityRowSchema } from "./activity-rows";

export interface ActivityFilters {
  device: string;
  event: ActivityEvent | "all";
  from: string;
  to: string;
  user: string;
}

export const NO_FILTERS: ActivityFilters = {
  device: "",
  event: "all",
  from: "",
  to: "",
  user: "",
};

/** Newest first; a range of the log is plenty for a scoring club. */
const ROW_LIMIT = 500;
const DAY_MS = 86_400_000;

const LIKE_SPECIALS = /[%_,()\\]/gu;
const likePattern = (text: string) =>
  `%${text.trim().replaceAll(LIKE_SPECIALS, "")}%`;

export const activityQuery = (filters: ActivityFilters) =>
  queryOptions({
    queryFn: async () => {
      let query = createClient()
        .from("activity_log")
        .select("id, at, login_id, event, device_id, detail")
        .order("at", { ascending: false })
        .limit(ROW_LIMIT);
      if (filters.event !== "all") {
        query = query.eq("event", filters.event);
      }
      if (filters.user.trim() !== "") {
        query = query.ilike("login_id", likePattern(filters.user));
      }
      if (filters.device.trim() !== "") {
        query = query.ilike("device_id", likePattern(filters.device));
      }
      if (filters.from) {
        query = query.gte("at", new Date(filters.from).toISOString());
      }
      if (filters.to) {
        // The end date is a whole day.
        query = query.lt(
          "at",
          new Date(new Date(filters.to).getTime() + DAY_MS).toISOString()
        );
      }
      const { data, error } = await query;
      if (error) {
        throw loadError("Could not load the activity log.", error);
      }
      return activityRowSchema.array().parse(data);
    },
    queryKey: ["activity-log", filters],
  });

export const useActivity = (filters: ActivityFilters) =>
  useQuery(activityQuery(filters));
