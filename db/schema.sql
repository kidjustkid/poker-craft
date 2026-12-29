CREATE TABLE IF NOT EXISTS tournaments (
  owner_id bigint NOT NULL,
  tournament_id text NOT NULL,
  name text NOT NULL,
  first_seen timestamp NOT NULL,
  started timestamp,
  cost integer,
  fee integer,
  bounty integer,
  field_size integer,
  prize_pool bigint,
  place integer,
  entries integer,
  payout bigint,
  summary text,
  PRIMARY KEY (owner_id, tournament_id)
);

CREATE TABLE IF NOT EXISTS hands (
  owner_id bigint NOT NULL,
  tournament_id text NOT NULL,
  hand_id text NOT NULL,
  played timestamp NOT NULL,
  raw text NOT NULL,
  details jsonb NOT NULL,
  PRIMARY KEY (owner_id, hand_id),
  FOREIGN KEY (owner_id, tournament_id) REFERENCES tournaments
);
CREATE INDEX IF NOT EXISTS hands_by_tournament ON hands(owner_id, tournament_id, played);
