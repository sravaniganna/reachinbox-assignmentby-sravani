import Imap from "imap";
import { simpleParser } from "mailparser";
import { indexEmail } from "./elasticService";
import { classifyEmail } from "./aiClassifier";
import { notifyInterested } from "./notifier";
import { logger } from "../utils/logger";
import { Email } from "../models/Email";
import { v4 as uuidv4 } from "uuid";
import { google } from "google-auth-library";

type ImapAccount = {
  user: string;
  password?: string;
  host: string;
  port: number;
  tls: boolean;
  accountId: string;
  oauth2?: { provider: string; clientId: string; clientSecret: string; refreshToken: string };
};

async function getGmailAccessToken(oauthConfig: { clientId: string; clientSecret: string; refreshToken: string; }) {
  try {
    const oAuth2Client = new google.auth.OAuth2(oauthConfig.clientId, oauthConfig.clientSecret);
    oAuth2Client.setCredentials({ refresh_token: oauthConfig.refreshToken });
    const res = await oAuth2Client.getAccessToken();
    const token = res?.token;
    return token || null;
  } catch (e) {
    logger.error("Failed to get Gmail access token", { err: (e as any).toString() });
    return null;
  }
}

function openBox(imap: any, boxName: string) {
  return new Promise((resolve, reject) => {
    imap.openBox(boxName, true, (err: any, box: any) => {
      if (err) reject(err);
      else resolve(box);
    });
  });
}

export async function startImapSync(accounts: ImapAccount[]) {
  logger.info("Starting IMAP sync for accounts", { count: accounts.length });
  for (const acct of accounts) {
    try {
      // Build connection options with either password or OAuth2 for Gmail
      let imapConfig: any = {
        user: acct.user,
        host: acct.host,
        port: acct.port,
        tls: acct.tls
      };

      if (acct.oauth2 && acct.oauth2.provider === "gmail") {
        const token = await getGmailAccessToken({
          clientId: acct.oauth2.clientId,
          clientSecret: acct.oauth2.clientSecret,
          refreshToken: acct.oauth2.refreshToken
        });
        if (token) {
          const xoauth2 = Buffer.from(`user=${acct.user}\x01auth=Bearer ${token}\x01\x01`).toString("base64");
          imapConfig.xoauth2 = xoauth2;
        } else {
          if (acct.password) imapConfig.password = acct.password;
        }
      } else {
        if (acct.password) imapConfig.password = acct.password;
      }

      const imap = new Imap(imapConfig);

      imap.once("ready", async () => {
        logger.info("IMAP ready", { accountId: acct.accountId, user: acct.user });

        imap.getBoxes(async (err: any, boxes: any) => {
          if (err) {
            logger.error("Error listing boxes", { err });
            return;
          }
          const folderNames = Object.keys(boxes);

          for (const folder of folderNames) {
            try {
              await openBox(imap, folder);
              const sinceDate = new Date();
              sinceDate.setDate(sinceDate.getDate() - 30);
              imap.search([["SINCE", sinceDate.toISOString().slice(0,10)]], (err2: any, results: any[]) => {
                if (err2) {
                  logger.error("Search error", { err2 });
                  return;
                }
                if (!results || results.length === 0) return;
                const f = imap.fetch(results, { bodies: "", struct: true });

                f.on("message", (msg: any) => {
                  let raw = "";
                  msg.on("body", (stream: any) => {
                    stream.on("data", (chunk: any) => {
                      raw += chunk.toString("utf8");
                    });
                  });
                  msg.once("end", async () => {
                    try {
                      const parsed = await simpleParser(raw);
                      const email: Email = {
                        id: parsed.messageId || uuidv4(),
                        accountId: acct.accountId,
                        folder: folder,
                        from: parsed.from?.text || "",
                        to: parsed.to?.value?.map((t: any) => t.address) || [],
                        subject: parsed.subject || "",
                        date: parsed.date ? parsed.date.toISOString() : new Date().toISOString(),
                        text: parsed.text || "",
                        html: parsed.html,
                        attachments: (parsed.attachments || []).map((att:any) => ({ filename: att.filename, contentType: att.contentType, size: att.size }))
                      };

                      const labels = await classifyEmail(email);
                      email.labels = labels;
                      await indexEmail(email);

                      if (labels.includes("Interested")) {
                        await notifyInterested(email);
                      }
                    } catch (e) {
                      logger.error("Error parsing message", { err: (e as any).toString() });
                    }
                  });
                });

                f.once("error", (errFetch: any) => logger.error("Fetch error", { errFetch }));
                f.once("end", () => logger.info("Done fetching messages for folder", { folder }));
              });
            } catch (e) {
              logger.error("Error opening box", { folder, err: (e as any).toString() });
            }
          }
        });

        imap.on("mail", (numNew: number) => {
          logger.info("New mail event", { accountId: acct.accountId, numNew });
          imap.search(["UNSEEN"], (err: any, results: any[]) => {
            if (err) return logger.error("Search on new mail failed", { err });
            if (!results || results.length === 0) return;
            const fetch = imap.fetch(results, { bodies: "" });
            fetch.on("message", (msg: any) => {
              let raw = "";
              msg.on("body", (stream: any) => {
                stream.on("data", (chunk: any) => raw += chunk.toString("utf8"));
              });
              msg.once("end", async () => {
                try {
                  const parsed = await simpleParser(raw);
                  const email: Email = {
                    id: parsed.messageId || uuidv4(),
                    accountId: acct.accountId,
                    folder: "INBOX",
                    from: parsed.from?.text || "",
                    to: parsed.to?.value?.map((t: any) => t.address) || [],
                    subject: parsed.subject || "",
                    date: parsed.date ? parsed.date.toISOString() : new Date().toISOString(),
                    text: parsed.text || "",
                    html: parsed.html
                  };
                  const labels = await classifyEmail(email);
                  email.labels = labels;
                  await indexEmail(email);
                  if (labels.includes("Interested")) await notifyInterested(email);
                } catch (e) {
                  logger.error("Error parsing new message", { err: (e as any).toString() });
                }
              });
            });
          });
        });
      });

      imap.once("error", (err: any) => logger.error("IMAP error", { err }));
      imap.once("end", () => logger.info("IMAP connection ended", { accountId: acct.accountId }));
      imap.connect();
    } catch (e) {
      logger.error("Failed to init IMAP for account", { accountId: acct.accountId, err: (e as any).toString() });
    }
  }
}
