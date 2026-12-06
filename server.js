import { createApp } from './src/app.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const app = createApp();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`LEXI — Aide dans la Vie écoute sur http://0.0.0.0:${port}`);
});

function shutdown(signal) {
  console.log(`Signal ${signal} reçu, arrêt de LEXI.`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
