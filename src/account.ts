import type { AppSettings } from "./config.ts";
import type { Storage } from "./db.ts";
import { type CookieOptions, Router } from "express";
import cookieParser from "cookie-parser";
import { loginRules, registrationRules } from "./validation.ts";
import { matchedData } from "express-validator";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { randomBytes } from "node:crypto";
import { makeAccessToken, makeTokenHash, newRefreshToken } from "./tokens.ts";
import { mandatoryOrigin } from "./origins.ts";

const BCRYPT_SALT_LENGTH = 12;
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_COOKIE_NAME = "refresh_token";

type AuthData = {
  email: string;
  password: string;
};

export const routesAccount = (
  settings: AppSettings,
  storage: Storage,
): Router => {
  const routes = Router();
  routes.use(cookieParser()); // no options, no decode

  const cookieOptions: CookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: settings.origin.startsWith("https://"), // to work only with https
    path: "/api/account",
  };

  routes.post("/register", ...registrationRules, async (req, res) => {
    const { email, password } = matchedData<AuthData>(req);
    const hash = await bcrypt.hash(password, BCRYPT_SALT_LENGTH);
    if (!storage.addUser(email, hash)) {
      res
        .status(409)
        .json({ error: "Account with this email already exists." });
      return;
    }
    res.status(201).json({ message: "Account created." });
  });

  const loginLimits = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8", // 8th draft of IETF spec, sends X-Rate-Limit-*
    legacyHeaders: false, // no old spec headers
    message: { error: "Too many requests. Please try again later." },
  });

  const fakeHash = bcrypt.hashSync(
    randomBytes(16).toString("hex"),
    BCRYPT_SALT_LENGTH,
  );

  routes.post("/login", loginLimits, ...loginRules, async (req, res) => {
    const { email, password } = matchedData<AuthData>(req);
    const user = storage.findUserByEmail(email);
    const isValid = await bcrypt.compare(
      password,
      user?.password_hash ?? fakeHash,
    );
    if (!user || !isValid) {
      res.status(401).json({ error: "Wrong email or password." });
      return;
    }
    const refreshToken = newRefreshToken();
    storage.addSesssion(
      makeTokenHash(refreshToken),
      user.id,
      Date.now() + SESSION_LIFETIME_MS,
    );
    res.cookie(TOKEN_COOKIE_NAME, refreshToken, {
      ...cookieOptions,
      maxAge: SESSION_LIFETIME_MS,
    });
    res.json({ accessToken: makeAccessToken(user.id, settings.jwtSecret) });
  });

  routes.post(
    "/refresh-token",
    mandatoryOrigin(settings.origin),
    (req, res) => {
      const token: unknown = req.cookies[TOKEN_COOKIE_NAME];
      const userId =
        typeof token === "string"
          ? storage.getSessionUserId(makeTokenHash(token))
          : undefined;
      if (userId === undefined) {
        res.status(401).json({ error: "Session expired. Please login again." });
        return;
      }
      res.json({ accessToken: makeAccessToken(userId, settings.jwtSecret) });
    },
  );

  routes.post("/logout", mandatoryOrigin(settings.origin), (req, res) => {
    const token: unknown = req.cookies[TOKEN_COOKIE_NAME];
    if (typeof token === "string") {
      storage.removeSession(makeTokenHash(token));
    }
    res.clearCookie(TOKEN_COOKIE_NAME, cookieOptions);
    res.sendStatus(204);
  });

  return routes;
};
