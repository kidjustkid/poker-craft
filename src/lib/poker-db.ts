import postgres from "postgres";
import type { ExportGG } from "./gg.ts";

const globalDb = globalThis as typeof globalThis & { pokerSql?: postgres.Sql };

export function database() {
  if (!process.env.POKER_DB_PASSWORD) throw new Error("Database not configured");
  return globalDb.pokerSql ??= postgres({
    host: "127.0.0.1", port: 55432, database: "poker", username: "poker",
    password: process.env.POKER_DB_PASSWORD, max: 4, idle_timeout: 5, connect_timeout: 3,
  });
}

export async function saveExports(sql: postgres.ISql, owner: number, files: ExportGG[]) {
  let hands = 0, results = 0;
  // Lock tournament rows in a consistent order across concurrent uploads.
  for (const { id, name, date, result, hands: records } of [...files].sort((a,b) => a.id.localeCompare(b.id))) {
    await sql`INSERT INTO tournaments (owner_id, tournament_id, name, first_seen)
      VALUES (${owner}, ${id}, ${name}, ${date})
      ON CONFLICT (owner_id, tournament_id) DO UPDATE
      SET first_seen = least(tournaments.first_seen, excluded.first_seen)`;
    if (result) {
      const changed = await sql`UPDATE tournaments SET name=${name}, started=${date},
        cost=${result.cost}, fee=${result.fee}, bounty=${result.bounty},
        field_size=${result.field}, prize_pool=${result.pool}, place=${result.place},
        entries=${result.entries}, payout=${result.payout}, summary=${result.raw}
        WHERE owner_id=${owner} AND tournament_id=${id} AND summary IS DISTINCT FROM ${result.raw}`;
      results += changed.count;
    }
    if (records.length) {
      const inserted = await sql`INSERT INTO hands (owner_id, tournament_id, hand_id, played, raw, details)
        SELECT ${owner}, ${id}, "handId", played, raw, details
        FROM jsonb_to_recordset(${JSON.stringify(records)}::text::jsonb)
          AS h("handId" text, played timestamp, raw text, details jsonb)
        ON CONFLICT (owner_id, hand_id) DO NOTHING`;
      hands += inserted.count;
    }
  }
  return { hands, results };
}

type Tournament = {
  id: string; name: string; date: string; cost: number | null; entries: number | null;
  place: number | null; field: number | null; payout: number | null; hands: number;
};

export function tournaments(sql: postgres.ISql, owner: number) {
  return sql<Tournament[]>`
    SELECT t.tournament_id AS id, t.name, to_char(coalesce(t.started,t.first_seen),'YYYY-MM-DD HH24:MI') AS date,
      t.cost, t.entries, t.place, t.field_size AS field, t.payout::float8 AS payout, count(h.hand_id)::int AS hands
    FROM tournaments t LEFT JOIN hands h USING (owner_id, tournament_id)
    WHERE t.owner_id=${owner}
    GROUP BY t.owner_id, t.tournament_id ORDER BY date DESC, id DESC`;
}
