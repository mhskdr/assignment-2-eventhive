import app from "./app";
import config from "./config";
import { initDB } from "./db";

const dbReady = initDB();

const main = async () => {
  await dbReady;
  app.listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });
};

if (!process.env["VERCEL"]) {
  main();
}

export default app;