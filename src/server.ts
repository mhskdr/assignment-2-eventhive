import app from "./app";
import config from "./config";
import { initDB } from "./db";

// Make sure the tables exist. On Vercel (serverless) this runs once per cold start.
const dbReady = initDB();

const main = async () => {
  await dbReady;
  app.listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });
};

// On Vercel the platform invokes the exported app; locally we start a server.
if (!process.env["VERCEL"]) {
  main();
}

export default app;