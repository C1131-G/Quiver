"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";
import { loadError } from "@/lib/supabase/load-error";

const noteSchema = z.object({
  athlete: z.object({ full_name: z.string() }).nullable(),
  id: z.string(),
  notes: z.string(),
  scorer: z.object({ full_name: z.string() }).nullable(),
  session_date: z.string(),
  title: z.string().nullable(),
});

export type CoachNote = z.output<typeof noteSchema>;

const NOTE_LIMIT = 500;

/** Every session note a coach wrote, newest first. */
export const notesQuery = () =>
  queryOptions({
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("sessions")
        .select(
          "id, notes, session_date, title, athlete:athletes(full_name), scorer:profiles!scorer_id(full_name)"
        )
        .not("notes", "is", null)
        .is("trashed_at", null)
        .order("session_date", { ascending: false })
        .limit(NOTE_LIMIT);
      if (error) {
        throw loadError("Could not load coach notes.", error);
      }
      return noteSchema.array().parse(data);
    },
    queryKey: ["coach-notes"],
  });

export const useNotes = () => useQuery(notesQuery());

/** Notes matching a search over athlete, coach and the note itself. */
export const filterNotes = (notes: readonly CoachNote[], search: string) => {
  const query = search.trim().toLowerCase();
  if (query === "") {
    return notes;
  }
  return notes.filter((note) =>
    [note.athlete?.full_name, note.scorer?.full_name, note.title, note.notes]
      .join(" ")
      .toLowerCase()
      .includes(query)
  );
};
