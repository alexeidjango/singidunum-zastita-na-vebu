import { join } from "node:path";
import type { ErrorRequestHandler } from "express";
import express from "express";
import type { AppSettings } from "./config.ts";
import { securityHeaders } from "./headers.ts";
import { corsPolicy, denyOtherOrigin } from "./origins.ts";
import type { Storage } from "./db.ts";
import { routesAccount } from "./account.ts";
import { routesNotes } from "./notes.ts";

const PUBLIC = join(import.meta.dirname, "..", "public");

const errorStatus = (error: unknown): number => {
  if (typeof error === "object" && error !== null && "status" in error) {
    const { status } = error;
    if (typeof status === "number" && status >= 400 && status < 500) {
      return status;
    }
  }
  return 500;
};

const processError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = errorStatus(error);
  if (status === 500) {
    console.error(error instanceof Error ? error.stack : "Unknown error"); // logs on the server, doesn't go to client
  }
  res.status(status).json({
    error: status === 500 ? "Server error." : "Bad request.",
  });
};

export const createApplication = (settings: AppSettings, storage: Storage) => {
  const app = express();

  app.use(securityHeaders);
  app.use(denyOtherOrigin(settings.origin));
  app.use(corsPolicy(settings.origin));
  app.use(express.json({ limit: "16kb" })); // max request body size

  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.use("/api/account", routesAccount(settings, storage));
  app.use("/api/notes", routesNotes(settings.jwtSecret, storage));

  app.use(express.static(PUBLIC));
  app.use((_req, res) => {
    res.status(404).json({ error: "Page not found." });
  });
  app.use(processError);
  return app;
};
