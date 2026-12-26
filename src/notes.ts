import { Router, type Response } from "express";
import type { Storage } from "./db.ts";
import { loggedInUserId, loginRequired } from "./tokens.ts";
import {
  noteContentChangeRules,
  noteContentsRules,
  noteIdRules,
} from "./validation.ts";
import { matchedData } from "express-validator";
import { exportNotePage } from "./export.ts";

type NoteId = { id: number };
type NoteContents = { title: string; text: string };

const noteNotFound = (res: Response): void => {
  res.status(404).json({ error: "Not Found." });
};

export const routesNotes = (jwtSecret: string, storage: Storage): Router => {
  const routes = Router();
  routes.use(loginRequired(jwtSecret));

  routes.get("/", (_req, res) =>
    res.json({
      notes: storage.listNotes(loggedInUserId(res)),
    }),
  );

  routes.post("/", ...noteContentsRules, (req, res) => {
    const { title, text } = matchedData<NoteContents>(req);
    const noteId = storage.addNote(loggedInUserId(res), title, text);
    res.status(201).json({ id: noteId });
  });

  routes.get("/:id", ...noteIdRules, (req, res) => {
    const { id } = matchedData<NoteId>(req);
    const note = storage.getNote(id, loggedInUserId(res));
    if (!note) {
      noteNotFound(res);
      return;
    }
    res.json(note);
  });

  routes.get("/:id/html", ...noteIdRules, (req, res) => {
    const { id } = matchedData<NoteId>(req);
    const note = storage.getNote(id, loggedInUserId(res));
    if (!note) {
      noteNotFound(res);
      return;
    }
    res.attachment(`note-${id}.html`).send(exportNotePage(note));
  });

  routes.put("/:id", ...noteContentChangeRules, (req, res) => {
    const { id, title, text } = matchedData<NoteId & NoteContents>(req);
    if (!storage.changeNote(id, loggedInUserId(res), title, text)) {
      noteNotFound(res);
      return;
    }
    res.sendStatus(204);
  });

  routes.delete("/:id", ...noteIdRules, (req, res) => {
    const { id } = matchedData<NoteId>(req);
    if (!storage.deleteNote(id, loggedInUserId(res))) {
      noteNotFound(res);
      return;
    }
    res.sendStatus(204);
  });

  return routes;
};
