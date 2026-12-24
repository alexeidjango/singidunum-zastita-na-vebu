import { readAppSettings } from "./config.ts";
import { join } from "node:path";
import { getStorage } from "./db.ts";
import { createApplication } from "./application.ts";

const HOST = "127.0.0.1";

const settings = readAppSettings();
const storage = getStorage(join(import.meta.dirname, "..", "notes.sqlite"));

const server = createApplication(settings, storage).listen(settings.port, HOST);

server.on("listening", () => {
  console.log(
    `Notes application: listening on http://${HOST}:${settings.port}`,
  );
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${settings.port} is busy.`
      : error.message,
  );
  process.exit(1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close();
    storage.close();
    process.exit(0);
  });
}
