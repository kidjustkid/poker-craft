import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseGG } from "./src/lib/gg.ts";
import { database, saveExports, tournaments } from "./src/lib/poker-db.ts";

const result = `Tournament #123, Test $1.08, Hold'em No Limit
Buy-in: $0.49+$0.09+$0.5
2579 Players
Total Prize Pool: $2,553.21
Tournament started 2026/08/18 12:30:00
1107th : Hero, $0.25
You finished the tournament in 1107th place.
You made 1 re-entries and received a total of $0.25.`;

test("re-entry cost, payout and malformed files", () => {
  const { result: row } = parseGG(result.replaceAll("\n", "\r\n"));
  assert.equal(row.payout - row.cost * row.entries, -191);
  assert.equal(row.pool, 255321);
  assert.throws(() => parseGG("unknown"));
  assert.throws(() => parseGG("Poker Hand #TM123"));
});

const folder = process.env.GG_SAMPLE_DIR;
test("August 18 exports in either order, duplicates and user isolation", { skip: !folder }, async () => {
  const files = readdirSync(folder)
    .filter(f => /^GG20260818(?:-0(?:847|848|900|915|930|946) | - Tournament #305(?:635536|643218|645134|647153|649212|651177) )/.test(f))
    .map(f => parseGG(readFileSync(join(folder,f), "utf8")));
  assert.equal(files.length, 13);
  const sql = database();
  try {
    await sql.begin(async tx => {
      await tx`CREATE TEMP TABLE tournaments (LIKE public.tournaments INCLUDING ALL) ON COMMIT DROP`;
      await tx`CREATE TEMP TABLE hands (LIKE public.hands INCLUDING ALL) ON COMMIT DROP`;
      for (const owner of [1,2]) {
        const groups = [files.filter(f => f.result), files.filter(f => !f.result)];
        if (owner === 2) groups.reverse();
        for (const group of groups) await saveExports(tx, owner, group);
        assert.deepEqual(await saveExports(tx, owner, files), { hands: 0, results: 0 });
        const rows = await tournaments(tx, owner);
        assert.equal(rows.length, 6);
        assert.equal(rows.reduce((sum,r) => sum + r.hands, 0), 866);
        assert.equal(rows.find(r => r.id === "305651177").hands, 97);
        assert.equal(rows.reduce((sum,r) => sum + r.payout - r.cost*r.entries, 0), 8391);
      }
    });
  } finally { await sql.end(); }
});
