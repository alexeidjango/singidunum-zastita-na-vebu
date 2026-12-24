import type { RequestHandler } from "express";
import cors from "cors";

export const denyOtherOrigin =
  (allowed: string): RequestHandler =>
  (req, res, next) => {
    const origin = req.get("Origin");
    if (origin !== undefined && origin !== allowed) {
      // will pass with an empty origin
      res.status(403).json({ error: "Origin not allowed." });
      return;
    }
    next();
  };

export const corsPolicy = (allowed: string): RequestHandler =>
  cors({
    origin: allowed,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Authorization", "Content-Type"],
  });

export const mandatoryOrigin =
  (allowed: string): RequestHandler =>
  (req, res, next) => {
    if (req.get("Origin") !== allowed) {
      res.status(403).json({ error: "Origin not allowed." });
      return;
    }
    next();
  };
