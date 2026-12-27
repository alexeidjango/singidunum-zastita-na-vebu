import type { Note } from "./db.ts";

const REPLACEMENTS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// AM: lame as it is; I'd definitely use a 3rd party, well-established escaper
export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) => REPLACEMENTS[ch] ?? ch);

export const exportNotePage = (note: Note): string => {
  const title = escapeHtml(note.title);
  const text = escapeHtml(note.text);
  return `<!doctype html>
<html lang="sr">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
  </head>
  <body>
    <h1>${title}</h1>
    <pre>${text}</pre>
  </body>
</html> 
`;
};
