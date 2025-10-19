import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import emailsRouter from "./routes/emails";
import { ensureIndex } from "./services/elasticService";

export const createApp = async () => {
  await ensureIndex();
  const app = express();
  app.use(cors());
  app.use(bodyParser.json());

  app.use("/emails", emailsRouter);

  app.get("/", (req, res) => res.send("ReachInbox backend running"));
  return app;
};
