import dotenv from "dotenv";
dotenv.config();
import { createApp } from "./app";
import { startImapSync } from "./services/imapService";
import { logger } from "./utils/logger";

async function main() {
  const app = await createApp();
  const port = process.env.PORT || 4000;
  app.listen(port, () => logger.info(`Server listening on ${port}`));

  const accountsRaw = process.env.IMAP_ACCOUNTS_JSON;
  if (accountsRaw) {
    try {
      const accounts = JSON.parse(accountsRaw);
      if (Array.isArray(accounts) && accounts.length > 0) {
        startImapSync(accounts);
      } else {
        logger.info("IMAP accounts array empty or not provided");
      }
    } catch (e) {
      logger.error("Invalid IMAP_ACCOUNTS_JSON env var", { err: (e as any).toString() });
    }
  } else {
    logger.warn("No IMAP accounts configured. Set IMAP_ACCOUNTS_JSON in .env");
  }
}

main().catch(err => {
  console.error("Fatal error", err);
  process.exit(1);
});
