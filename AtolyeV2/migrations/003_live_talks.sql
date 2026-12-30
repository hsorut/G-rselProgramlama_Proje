CREATE TABLE IF NOT EXISTS live_talk (
  id INTEGER PRIMARY KEY CHECK(id=1),
  idx INTEGER REFERENCES teams(idx),
  started INTEGER,
  ends INTEGER
);

CREATE TABLE IF NOT EXISTS done_talks (
  idx INTEGER PRIMARY KEY REFERENCES teams(idx),
  finished INTEGER NOT NULL
);

PRAGMA user_version = 3;
