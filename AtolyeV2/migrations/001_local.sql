-- A database is a single isolated course. No cross-course lookups or shared accounts.
CREATE TABLE event (
 id INTEGER PRIMARY KEY CHECK(id=1), scope TEXT NOT NULL UNIQUE, revision INTEGER DEFAULT 1,
 published INTEGER, friday INTEGER, calendarVersion INTEGER DEFAULT 1, start INTEGER, end INTEGER, talk INTEGER,
 planVersion INTEGER DEFAULT 1, capacity INTEGER NOT NULL CHECK(capacity>0), warning INTEGER DEFAULT 0,
 resultsAt INTEGER, resultsBy INTEGER, seq INTEGER DEFAULT 1
);
CREATE TABLE accounts (
 id INTEGER PRIMARY KEY, first TEXT NOT NULL, last TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT
);
CREATE TABLE enrollment (
 id INTEGER PRIMARY KEY REFERENCES accounts, role TEXT NOT NULL CHECK(role IN ('student','teacher','rep')),
 status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')), created INTEGER NOT NULL
);
CREATE UNIQUE INDEX admin_role ON enrollment(role) WHERE role<>'student';
CREATE TABLE sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES accounts, expires INTEGER);
CREATE TABLE codes (
 user INTEGER PRIMARY KEY REFERENCES accounts, hash TEXT UNIQUE, purpose TEXT CHECK(purpose IN ('initial','reset')),
 expires INTEGER, attempts INTEGER DEFAULT 0
);
CREATE TABLE setup (role TEXT PRIMARY KEY CHECK(role IN ('rep','teacher')), hash TEXT UNIQUE, expires INTEGER);
CREATE TABLE teams (
 idx INTEGER PRIMARY KEY CHECK(idx BETWEEN 1 AND 5), name TEXT NOT NULL, title TEXT NOT NULL DEFAULT '',
 captain INTEGER UNIQUE REFERENCES enrollment, FOREIGN KEY(idx,captain) REFERENCES members(idx,user) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE members (user INTEGER PRIMARY KEY REFERENCES enrollment, idx INTEGER REFERENCES teams, UNIQUE(idx,user));
CREATE TABLE slots (kind TEXT PRIMARY KEY CHECK(kind IN ('mid','final','slides')), opens INTEGER, closes INTEGER);
INSERT INTO slots(kind) VALUES('mid'),('final'),('slides');
CREATE TABLE overrides (
 kind TEXT REFERENCES slots, idx INTEGER CHECK(idx BETWEEN 0 AND 5), extra INTEGER,
 mode TEXT DEFAULT 'auto' CHECK(mode IN ('auto','open','closed')), reason TEXT, updated INTEGER, actor INTEGER REFERENCES accounts,
 PRIMARY KEY(kind,idx)
);
CREATE TABLE messages (
 id INTEGER PRIMARY KEY, idx INTEGER, recipient INTEGER REFERENCES accounts, title TEXT NOT NULL, body TEXT NOT NULL,
 created INTEGER, author INTEGER REFERENCES accounts, category TEXT, dedupe TEXT UNIQUE, expires INTEGER
);
CREATE TABLE read_state (user INTEGER PRIMARY KEY REFERENCES accounts, lastId INTEGER NOT NULL);
CREATE TABLE audit (id INTEGER PRIMARY KEY, actor INTEGER REFERENCES accounts, action TEXT, target TEXT, created INTEGER);
CREATE TABLE transfers (
 id TEXT PRIMARY KEY, idx INTEGER NOT NULL REFERENCES teams, kind TEXT NOT NULL REFERENCES slots, actor INTEGER REFERENCES accounts,
 name TEXT, size INTEGER, created INTEGER, expires INTEGER, UNIQUE(idx,kind)
);
CREATE TABLE archives (
 id TEXT PRIMARY KEY, actor INTEGER REFERENCES accounts, created INTEGER, manifest TEXT NOT NULL,
 digest TEXT, size INTEGER, verified INTEGER, approved INTEGER
);
CREATE TABLE versions (
 id TEXT PRIMARY KEY, idx INTEGER NOT NULL REFERENCES teams, kind TEXT NOT NULL REFERENCES slots,
 actor INTEGER REFERENCES accounts, name TEXT NOT NULL, size INTEGER NOT NULL, version INTEGER NOT NULL,
 created INTEGER NOT NULL, deadline INTEGER NOT NULL, digest TEXT NOT NULL, data BLOB, archive TEXT REFERENCES archives,
 UNIQUE(idx,kind,version), CHECK((archive IS NULL AND data IS NOT NULL) OR (archive IS NOT NULL AND data IS NULL))
);
CREATE TABLE reviews (
 id INTEGER PRIMARY KEY, file TEXT REFERENCES versions, actor INTEGER REFERENCES accounts, created INTEGER NOT NULL,
 decision TEXT CHECK(decision IN ('approved','correct')), note TEXT, untilTime INTEGER
);
CREATE TABLE plan (
 pos INTEGER PRIMARY KEY, idx INTEGER UNIQUE REFERENCES teams, label TEXT NOT NULL,
 start INTEGER NOT NULL, end INTEGER NOT NULL CHECK(end>start)
);
CREATE TABLE rounds (
 id INTEGER PRIMARY KEY, parent INTEGER REFERENCES rounds, generation INTEGER NOT NULL
);
CREATE TABLE ballots (
 round INTEGER REFERENCES rounds, idx INTEGER REFERENCES teams, opened INTEGER, ends INTEGER, PRIMARY KEY(round,idx)
);
CREATE TABLE participation (
 round INTEGER, idx INTEGER, user INTEGER REFERENCES enrollment, PRIMARY KEY(round,idx,user),
 FOREIGN KEY(round,idx) REFERENCES ballots
) WITHOUT ROWID;
CREATE TABLE counts (
 round INTEGER, idx INTEGER, total INTEGER DEFAULT 0, n INTEGER DEFAULT 0, PRIMARY KEY(round,idx),
 FOREIGN KEY(round,idx) REFERENCES ballots
);
CREATE TABLE results (idx INTEGER PRIMARY KEY REFERENCES teams, rank INTEGER UNIQUE, average REAL, tie INTEGER, n INTEGER);
PRAGMA user_version = 1;
