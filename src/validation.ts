import type { RequestHandler } from "express";
import { body, param, validationResult } from "express-validator";

const notifyErrors: RequestHandler = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    next();
    return;
  }
  const fields = errors.array({ onlyFirstError: true }).map((error) => ({
    field: error.type === "field" ? error.path : error.type, // TODO: it would be much better to show all errors
    message: error.msg,
  }));
  res.status(400).json({ error: "Validation errors.", fields });
};

const validateEmail = () =>
  body("email", "Please enter correct email.")
    .isString() // jer moze biti i objekat
    .bail() // stop running validation if any has failed
    .trim()
    .toLowerCase()
    .isEmail();

const validateNewPassword = () =>
  body("password", "Password must have between 10 and 72 chars.")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 10 })
    .custom((value: string) => Buffer.byteLength(value, "utf8") <= 72);

const validateNoteId = () =>
  param("id", "Incorrect note id").isInt({
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
  });

const validateNoteContents = () => [
  body("title", "Note title must have between 1 and 100 characters.")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 }),
  body("text", "Note text must have between 1 and 2000 characters.")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max: 2000 }),
];

export const registrationRules: RequestHandler[] = [
  validateEmail(),
  validateNewPassword(),
  notifyErrors,
];
export const loginRules: RequestHandler[] = [
  validateEmail(),
  body("password", "Please enter the password.")
    .isString()
    .bail()
    .trim()
    .notEmpty(),
  notifyErrors,
];

export const noteIdRules: RequestHandler[] = [validateNoteId(), notifyErrors];

export const noteContentsRules: RequestHandler[] = [
  ...validateNoteContents(),
  notifyErrors,
];

export const noteContentChangeRules: RequestHandler[] = [
  validateNoteId(),
  ...validateNoteContents(),
  notifyErrors,
];
