import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@workspace/shared/database.types";

import type { SyncedTable } from "@/db/rows";

import { toSyncError } from "./errors";
import type { Remote, UpsertBatch } from "./push";

interface Response {
  error: { code?: string; message: string } | null;
  status: number;
}

const orThrow = <TResponse extends Response>(response: TResponse) => {
  if (response.error) {
    throw toSyncError(response.status, response.error);
  }
  return response;
};

const upsertBatch = (client: SupabaseClient<Database>, batch: UpsertBatch) => {
  // Each table is named on its own so the rows are checked against it.
  switch (batch.table) {
    case "arrows": {
      return client.from("arrows").upsert(
        batch.rows.map((row) => ({
          arrow_diameter_mm: row.arrow_diameter_mm ?? null,
          arrow_no: row.arrow_no,
          end_id: row.end_id,
          id: row.id,
          target_layout_version: row.target_layout_version ?? 1,
          target_x: row.target_x ?? null,
          target_y: row.target_y ?? null,
          updated_at: row.updated_at,
          value: row.value,
        }))
      );
    }
    case "ends": {
      return client.from("ends").upsert(
        batch.rows.map((row) => ({
          end_no: row.end_no,
          id: row.id,
          reopen_reason: row.reopen_reason ?? null,
          round_id: row.round_id,
          submitted_at: row.submitted_at ?? null,
        }))
      );
    }
    case "rounds": {
      return client.from("rounds").upsert(batch.rows);
    }
    case "sessions": {
      return client.from("sessions").upsert(batch.rows);
    }
    default: {
      const unknownTable: never = batch;
      throw new Error(`Unknown table ${JSON.stringify(unknownTable)}`);
    }
  }
};

/** The push's view of the server, through the signed-in scorer's client. */
export const supabaseRemote = (client: SupabaseClient<Database>): Remote => ({
  remove: async (table: SyncedTable, ids: readonly string[]) => {
    orThrow(await client.from(table).delete().in("id", ids));
  },
  sessionStatus: async (id) => {
    const { data } = orThrow(
      await client.from("sessions").select("status").eq("id", id).maybeSingle()
    );
    return data?.status;
  },
  setFinished: async (session) => {
    const { data } = orThrow(
      await client
        .from("sessions")
        .update({
          completed_at: session.completed_at,
          status: session.status,
        })
        .eq("id", session.id)
        .select("id")
    );
    return (data?.length ?? 0) > 0;
  },
  upsert: async (batch) => {
    orThrow(await upsertBatch(client, batch));
  },
});
