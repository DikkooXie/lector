import { createTelemetryApp } from "./server.mjs";

const port = Number(process.env.PORT || 8788);
const host = process.env.HOST || "0.0.0.0";

const app = createTelemetryApp();

app.server.listen(port, host, () => {
  console.log(`[lector-telemetry] listening on http://${host}:${port} (db: ${app.config.dbPath})`);
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    app.close().then(() => process.exit(0));
  });
}
