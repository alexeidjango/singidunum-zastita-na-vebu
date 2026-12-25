import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import type { RequestHandler, Response } from "express";

const ACCESS_TOKEN_LIFETIME_SECONDS = 15 * 60; // 15 min

export const makeAccessToken = (userId: number, secret: string): string =>
  jwt.sign({}, secret, {
    algorithm: "HS256",
    subject: String(userId),
    expiresIn: ACCESS_TOKEN_LIFETIME_SECONDS,
  });

const getUserIdFromToken = (
  token: string,
  secret: string,
): number | undefined => {
  try {
    const contents = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const userId =
      typeof contents === "string" ? Number.NaN : Number(contents.sub);
    return Number.isSafeInteger(userId) ? userId : undefined;
  } catch {
    return undefined;
  }
};

export const newRefreshToken = (): string =>
  randomBytes(32).toString("base64url");

export const makeRefreshTokenHashDigest = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const requestLogin =
  (secret: string): RequestHandler =>
  (req, res, next) => {
    const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
    const userId =
      scheme === "Bearer" && token
        ? getUserIdFromToken(token, secret)
        : undefined;
    if (userId === undefined) {
      res.status(401).json({ error: "Login required." });
      return;
    }
    res.locals["userId"] = userId;
    next();
  };

export const loggedInUserId = (res: Response): number =>
  res.locals["userId"] as number;
