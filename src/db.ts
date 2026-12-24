import { DatabaseSync } from "node:sqlite";

export type User = {
  id: number;
  password_hash: string;
};

export type ListNoteItem = {
  id: number;
  title: string;
  changed_at: string;
};

export type Note = ListNoteItem & {
  text: string;
};

const dbSeedSchema = `
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
    ) STRICT;

    CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id),
        expires INTEGER NOT NULL,
    ) STRICT;

    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id),
        title TEXT NOT NULL,
        text TEXT NOT NULL,
        changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ) STRICT;
`;

export type Storage = ReturnType<typeof getStorage>;

export const getStorage = (path: string) => {
  const db = new DatabaseSync(path);
  db.exec(dbSeedSchema);

  return {
    addUser: (email: string, passwordHash: string): boolean => {
      const result = db
        .prepare(
          "INSERT INTO users (email, password_hash) VALUES (?, ?) ON CONFLICT (email) DO NOTHING",
        )
        .run(email, passwordHash);
      return Number(result.changes) === 1;
    },
    findUserByEmail: (email: string) => {
      return db
        .prepare("SELECT id, password_hash FROM users WHERE email = ?")
        .get(email) as User | undefined;
    },
    addSesssion: (tokenHash: string, userId: number, expires: number) => {
      db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
      db.prepare(
        "INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)",
      ).run(tokenHash, userId, expires);
    },
    getSessionUserId: (tokenHash: string): number | undefined => {
      const row = db
        .prepare(
          "SELECT user_id FROM sessions WHERE token_hast = ? and expires > ?",
        )
        .get(tokenHash, Date.now()) as { user_id: number } | undefined;
      return row?.user_id;
    },
    removeSession: (tokenHash: string) => {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    },
    listNotes: (userId: number): ListNoteItem[] => {
      return db
        .prepare(
          "SELECT id, title, changed_at FROM notes WHERE user_id = ? ORDER BY id DESC",
        )
        .all(userId) as ListNoteItem[];
    },
    addNote: (userId: number, title: string, text: string): number => {
      const result = db
        .prepare("INSERT INTO notes (user_id, title, text) VALUES (?, ?, ?)")
        .run(userId, title, text);
      return Number(result.lastInsertRowid);
    },
    getNote: (noteId: number, userId: number): Note | undefined => {
      return db
        .prepare(
          "SELECT id, title, text, changed_at FROM notes WHERE id = ? and user_id = ?",
        )
        .get(noteId, userId) as Note | undefined;
    },
    changeNote: (
      noteId: number,
      userId: number,
      title: string,
      text: string,
    ): boolean => {
      const result = db
        .prepare(
          "UPDATE notes SET title = ?, text = ?, changed_at = CURRENT_TIMESTAMP WHERE id = ? and user_id = ?",
        )
        .run(title, text, noteId, userId);
      return Number(result.changes) === 1;
    },
    deleteNote: (noteId: number, userId: number): boolean => {
      const result = db
        .prepare("DELETE FROM notes where id = ? and user_id = ?")
        .run(noteId, userId);
      return Number(result.changes) === 1;
    },
    close: (): void => {
      db.close();
    },
  };
};
