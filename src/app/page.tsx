import Link from "next/link";
import { Header } from "./header";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { database, tournaments } from "@/lib/poker-db";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (cents: number) => dollars.format(cents / 100);

async function TournamentList({ owner, stats }: { owner: number; stats: boolean }) {
  let rows;
  try {
    rows = await tournaments(database(), owner);
  } catch {
    return <p role="alert">Couldn’t load tournaments. Check the database connection and reload.</p>;
  }
  if (!rows.length) return <div className="empty">
    <h2>No tournaments yet</h2>
    <p>Use Import to add your GGPoker hand histories and results.</p>
  </div>;

  if (stats) {
    const complete = rows.filter(row => row.payout !== null);
    const spent = complete.reduce((sum, r) => sum + r.cost! * r.entries!, 0);
    const paid = complete.reduce((sum, r) => sum + r.payout!, 0);
    const metrics = [
      ["Tournaments", rows.length],
      ["Hands", rows.reduce((sum, r) => sum + r.hands, 0)],
      ["Results", complete.length],
      ["Total buy-ins", complete.length ? money(spent) : "—"],
      ["Payout", complete.length ? money(paid) : "—"],
      ["Profit", complete.length ? money(paid - spent) : "—"],
      ["ROI", spent ? ((paid - spent) * 100 / spent).toFixed(2) + "%" : "—"],
    ];
    return <div className="grid"><table aria-label="Statistics">
      <tbody>{metrics.map(([label, value]) => <tr key={label}><th>{label}</th><td>{value}</td></tr>)}</tbody>
    </table></div>;
  }

  return <div className="grid">
    <table aria-label="GGPoker tournaments">
      <thead><tr>
        <th>Date</th><th>Tournament</th><th>Buy-in</th><th>Entries</th>
        <th>Place</th><th>Hands</th><th>Payout</th><th>Profit</th>
      </tr></thead>
      <tbody>{rows.map(row => {
        const profit = row.payout === null ? null : row.payout - row.cost! * row.entries!;
        return <tr key={row.id}>
          <td>{row.date}</td>
          <td title={"#" + row.id}>{row.cost === null ? row.name : row.name.replace(/ \$[\d,.]+$/, "")}</td>
          <td>{row.cost === null ? "—" : money(row.cost)}</td>
          <td>{row.entries ?? "—"}</td>
          <td>{row.place ? row.place + " / " + row.field : "—"}</td>
          <td>{row.hands || "—"}</td>
          <td>{row.payout === null ? "—" : money(row.payout)}</td>
          <td className={!profit ? "" : profit > 0 ? "win" : "loss"}>
            {profit === null ? "—" : (profit > 0 ? "+" : "") + money(profit)}
          </td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

async function Hands({ owner }: { owner: number }) {
  let hands;
  try {
    hands = await database()`
      SELECT hand_id, name, to_char(played, 'YYYY-MM-DD HH24:MI:SS') AS date,
        details->>'hero' AS cards, details->>'board' AS board, raw
      FROM hands JOIN tournaments USING (owner_id, tournament_id)
      WHERE owner_id = ${owner}
      ORDER BY played DESC, hand_id DESC LIMIT 50`;
  } catch {
    return <p role="alert">Couldn’t load hands. Check the database connection and reload.</p>;
  }
  if (!hands.length) return <p>No hand histories imported yet.</p>;
  return <>
    <p>Latest 50 hands · Select a hand to view its history.</p>
    {hands.map(hand => <details key={hand.hand_id}>
      <summary>{hand.date} · {hand.name} · {hand.cards ?? "—"} · {hand.board ?? "—"}</summary>
      <pre>{hand.raw}</pre>
    </details>)}
  </>;
}

const tabs = [
  { name: "Tournaments", href: "/", path: "M6 3h12v6a6 6 0 0 1-12 0V3Zm0 2H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-5 0h10" },
  { name: "Statistics", href: "/?tab=statistics", path: "M3 3v18h18M8 16v-5m5 5V5m5 11V8" },
];

export default async function Home({ searchParams }: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { tab } = await searchParams;
  const current = tabs.find(item => item.name.toLowerCase() === tab) ?? tabs[0];
  return <>
    <Header login={session.login} />
    <div className="shell">
      <nav aria-label="Workspace">
        {tabs.map(item => <Link key={item.name} href={item.href}
          aria-current={current === item ? "page" : undefined}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={item.path} />
          </svg>
          {item.name}
        </Link>)}
      </nav>
      <main className="workspace">
        <h1>{current.name}</h1>
        {current.name === "Hands"
          ? <Hands owner={session.githubUserId} />
          : <TournamentList owner={session.githubUserId} stats={current.name === "Statistics"} />}
      </main>
    </div>
  </>;
}
