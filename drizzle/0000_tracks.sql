CREATE TABLE track_frames (
 source TEXT NOT NULL,
 session TEXT NOT NULL,
 seq INTEGER NOT NULL,
 captured INTEGER NOT NULL,
 vessels TEXT NOT NULL,
 PRIMARY KEY(source,session,seq)
);
