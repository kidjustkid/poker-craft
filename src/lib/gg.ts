function required(text: string, pattern: RegExp) {
  const match = text.match(pattern);
  if (!match) throw new Error("Unsupported or incomplete GGPoker export");
  return match;
}

function cents(value: string) {
  const [, dollars, fraction = ""] = required(value, /^\$([\d,]+)(?:\.(\d{1,2}))?$/);
  const amount = Number(dollars.replaceAll(",", "") + fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount)) throw new Error("Invalid amount");
  return amount;
}

function timestamp(value: string) {
  const date = value.replaceAll("/", "-").replace(" ", "T");
  if (new Date(date + "Z").toISOString().slice(0, 19) !== date) throw new Error("Invalid date");
  return date;
}

function summary(raw: string) {
  const [, id, name] = required(raw, /^Tournament #(\d+), (.+), Hold'em No Limit$/m);
  const parts = required(raw, /^Buy-in: (.+)$/m)[1].split("+").map(cents);
  if (parts.length < 2 || parts.length > 3) throw new Error("Unknown buy-in");
  const [, reentries, paid] = required(raw,
    /^You (?:made (\d+) re-entr(?:ies|y) and )?received a total of (\$[\d,.]+)\.$/m);
  return {
    id, name, raw,
    started: timestamp(required(raw, /^Tournament started ([\d/]+ [\d:]+)/m)[1]),
    cost: parts.reduce((a, b) => a + b), fee: parts[1], bounty: parts[2] ?? 0,
    field: Number(required(raw, /^([\d,]+) Players/m)[1].replaceAll(",", "")),
    pool: cents(required(raw, /^Total Prize Pool: (.+)$/m)[1]),
    place: Number(required(raw, /^You finished the tournament in (\d+)/m)[1]),
    entries: Number(reentries ?? 0) + 1, payout: cents(paid),
  };
}

function hand(raw: string) {
  const [, handId, id, name, level, blinds, played] = required(raw,
    /^Poker Hand #(TM\d+): Tournament #(\d+), (.+) Hold'em No Limit - Level(\d+)\((.+)\) - ([\d/]+ [\d:]+)$/m);
  const [, table, seats, button] = required(raw, /^Table '(.+)' (\d+)-max Seat #(\d+) is the button/m);
  const players = Array.from(raw.matchAll(/^Seat (\d+): (.+?) \(([\d,]+) in chips\)/gm),
    ([, seat, player, stack]) => ({ seat: +seat, player, stack: Number(stack.replaceAll(",", "")) }));
  const [body, result] = raw.split("*** SUMMARY ***");
  if (!players.length || !body.includes("*** HOLE CARDS ***") || !result?.includes("Total pot"))
    throw new Error("Incomplete hand");
  let street = "PREFLOP";
  const actions = [];
  for (const line of body.split("\n")) {
    const marker = line.match(/^\*\*\* (FLOP|TURN|RIVER|SHOWDOWN) /);
    if (marker) street = marker[1];
    if (/^(?:[^:]+: (?:posts|folds|checks|calls|bets|raises|shows|mucks)|Uncalled bet |.+ collected )/.test(line))
      actions.push({ street, line });
  }
  const details = {
    table, seats: +seats, button: +button, level: +level, blinds, players, actions,
    hero: body.match(/^Dealt to Hero \[(.+?)\]/m)?.[1] ?? null,
    board: result.match(/^Board \[(.+?)\]/m)?.[1] ?? null,
  };
  return { id, name, handId, played: timestamp(played), raw, details };
}

export function parseGG(input: string) {
  const raw = input.replace(/\r\n?/g, "\n").trim();
  if (!raw || raw.includes("\0") || raw.includes("\uFFFD")) throw new Error("Invalid text");
  if (raw.startsWith("Tournament #")) {
    if (/\n(?:Tournament|Poker Hand) #/.test(raw)) throw new Error("Mixed exports");
    const result = summary(raw);
    return { id: result.id, name: result.name, date: result.started, result, hands: [] };
  }
  if (!raw.startsWith("Poker Hand #")) throw new Error("Unknown file");
  const hands = raw.split(/\n+(?=Poker Hand #)/).map(block => hand(block.trim()));
  hands.sort((a, b) => a.played.localeCompare(b.played));
  const { id, name, played } = hands[0];
  if (hands.some(h => h.id !== id)) throw new Error("Mixed tournaments");
  return { id, name, date: played, result: null, hands };
}

export type ExportGG = ReturnType<typeof parseGG>;
