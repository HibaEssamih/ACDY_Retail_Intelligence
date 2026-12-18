CREATE TABLE IF NOT EXISTS studies(id TEXT PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload)));
CREATE TABLE IF NOT EXISTS preferences(id INTEGER PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entities(study TEXT REFERENCES studies ON DELETE CASCADE,kind TEXT,label TEXT,PRIMARY KEY(study,kind,label));
CREATE TABLE IF NOT EXISTS stores(study TEXT REFERENCES studies ON DELETE CASCADE,id TEXT,brand TEXT,zone TEXT,mall TEXT,details TEXT,PRIMARY KEY(study,id));
CREATE TABLE IF NOT EXISTS evidence(study TEXT,store TEXT,source TEXT,kind TEXT,observed TEXT,result TEXT,details TEXT,FOREIGN KEY(study,store) REFERENCES stores ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS by_store ON evidence(study,store);
