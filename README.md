# Poker Craft

Use Node.js 24, pnpm and Docker Compose. Copy .env.example to .env.local on a fresh checkout.
Set the GitHub OAuth credentials, numeric GitHub user IDs (comma-separated), and separate random secrets for AUTH_SECRET and POKER_DB_PASSWORD. Generate each secret with `node -p "require('crypto').randomBytes(32).toString('hex')"`.
Register http://127.0.0.1:3001/auth/github/callback as the OAuth callback.

```sh
pnpm install
docker compose --env-file .env.local up -d --wait postgres
pnpm dev
```

Open http://127.0.0.1:3001. PostgreSQL listens on loopback port 55432. Docker initializes db/schema.sql on first launch. The poker-data volume stores private hand histories and results across restarts.

## Import

Select Import and drop up to 100 GGPoker English USD No Limit Hold'em tournament TXT exports (25 MB total). Upload results and histories together or separately. Each history file should cover one tournament. Repeated hand IDs are ignored per account. A corrected summary replaces the previous result for that tournament.

Dates use the original export clock. The first available hand time is shown until the result supplies the tournament start. Missing values appear as dashes. Buy-in includes fees and bounty. Profit is total payout less buy-in times entries, including re-entries. The payout includes any bounty winnings.

## Tests

Run `pnpm test` for the build, HTTP checks and parser tests. For the optional integration test, set GG_SAMPLE_DIR to the folder containing the August 18 sample set and run `node --env-file=.env.local --test import.test.mjs`. The integration test uses temporary tables. Keep personal exports outside the repository.
