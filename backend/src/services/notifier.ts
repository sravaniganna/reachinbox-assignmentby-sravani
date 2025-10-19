import axios from "axios";
import { logger } from "../utils/logger";

const SLACK_WEBHOOK = process.env.SLACK_WEBHOOK_URL;
const WEBHOOK_URL = process.env.WEBHOOK_URL;

export async function notifyInterested(email: any) {
  try {
    if (SLACK_WEBHOOK) {
      await axios.post(SLACK_WEBHOOK, {
        text: `:incoming_envelope: *Interested Email* \n*From*: ${email.from}\n*Subject*: ${email.subject}\n*Account*: ${email.accountId}`
      });
    }
    if (WEBHOOK_URL) {
      await axios.post(WEBHOOK_URL, { type: "interested_email", email });
    }
    logger.info("Notified external integrations for interested email", { id: email.id });
  } catch (err) {
    logger.error("Error notifying external integrations", { err: (err as any)?.toString() });
  }
}
