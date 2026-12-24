import { readConfig } from "./config.ts";
import { join } from "node:path";
import { getStorage } from "./db.ts";
import { createApplication } from "./application.ts";

const HOST = "127.0.0.1";

const config = readConfig();
const storage = getStorage(join(import.meta.dirname, "..", "notes.sqlite"));

const server = createApplication(config, storage).listen(config.port, HOST);

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${config.port} is busy.`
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
