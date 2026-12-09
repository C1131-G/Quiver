"use client";

import { Input } from "@workspace/ui/components/input";
import { Skeleton } from "@workspace/ui/components/skeleton";
import Link from "next/link";
import { useDeferredValue, useState } from "react";

import { PageHeader } from "@/components/page-header";

import { filterNotes, useNotes } from "./use-notes";

export const NotesPage = () => {
  const { data, error, isLoading } = useNotes();
  const [search, setSearch] = useState("");
  const deferred = useDeferredValue(search);
  const notes = data ? filterNotes(data, deferred) : [];

  return (
    <>
      <PageHeader
        description="What coaches wrote about a session: weather, equipment changes, technical cues."
        title="Coach notes"
      />
      <Input
        aria-label="Search notes"
        className="mb-4 max-w-xs"
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search athlete, coach or note"
        value={search}
      />
      {error ? <p role="alert">{error.message}</p> : null}
      {isLoading ? <Skeleton className="h-24 w-full" /> : null}
      {data && notes.length === 0 ? (
        <p className="text-muted-foreground text-sm">No notes match.</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {notes.map((note) => (
          <li className="border-border border p-4" key={note.id}>
            <p className="font-medium">
              <Link href={`/sessions/${note.id}`}>
                {note.athlete?.full_name ?? "Athlete"}
              </Link>{" "}
              <span className="text-muted-foreground text-xs font-normal">
                {note.session_date} · {note.scorer?.full_name ?? "Coach"}
              </span>
            </p>
            <p className="text-sm text-pretty">{note.notes}</p>
          </li>
        ))}
      </ul>
    </>
  );
};
