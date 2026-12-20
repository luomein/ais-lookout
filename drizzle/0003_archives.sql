CREATE TABLE session_archives (
 source TEXT NOT NULL,
 session TEXT NOT NULL,
 name TEXT,
 summaries TEXT NOT NULL,
 PRIMARY KEY(source,session)
);
