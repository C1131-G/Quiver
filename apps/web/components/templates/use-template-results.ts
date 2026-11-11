"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import { loadError } from "@/lib/supabase/load-error";
import {
  parseTableRows,
  sessionSummarySchema,
} from "@/lib/supabase/table-rows";

import { templateKeys } from "./use-templates";

/** Results of every session started from one scheduled plan. */
export const templateResultsQuery = (templateId: string) =>
  queryOptions({
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("session_summaries")
        .select("*")
        .eq("template_id", templateId)
        .order("athlete_name");
      if (error) {
        throw loadError("Could not load the results.", error);
      }
      return parseTableRows(
        sessionSummarySchema,
        data,
        "Could not load the results."
      );
    },
    queryKey: [...templateKeys.all, "results", templateId],
  });

export const useTemplateResults = (templateId: string) =>
  useQuery(templateResultsQuery(templateId));
