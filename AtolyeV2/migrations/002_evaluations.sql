CREATE TABLE IF NOT EXISTS eval_config (
  kind TEXT PRIMARY KEY CHECK(kind IN ('captain_team','member_team','captain_rep','captain_teacher','class_teacher')),
  open INTEGER NOT NULL DEFAULT 0,
  updated INTEGER
);
INSERT OR IGNORE INTO eval_config(kind,open) VALUES
  ('captain_team',0),('member_team',0),('captain_rep',0),('captain_teacher',0),('class_teacher',0);

CREATE TABLE IF NOT EXISTS eval_entries (
  kind TEXT NOT NULL REFERENCES eval_config(kind),
  rater INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  target INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  s1 INTEGER NOT NULL CHECK(s1 BETWEEN 1 AND 10),
  s2 INTEGER CHECK(s2 BETWEEN 1 AND 10),
  s3 INTEGER CHECK(s3 BETWEEN 1 AND 10),
  s4 INTEGER CHECK(s4 BETWEEN 1 AND 10),
  created INTEGER NOT NULL,
  PRIMARY KEY(kind,rater,target)
);

CREATE TABLE IF NOT EXISTS eval_comments (
  kind TEXT NOT NULL REFERENCES eval_config(kind),
  rater INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  comment TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  PRIMARY KEY(kind,rater)
);
PRAGMA user_version = 2;
