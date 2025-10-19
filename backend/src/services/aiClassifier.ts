import { Email } from "../models/Email";
import { logger } from "../utils/logger";

export async function classifyEmail(email: Email): Promise<string[]> {
  const text = ((email.subject || "") + " " + (email.text || "")).toLowerCase();
  const labels = new Set<string>();

  if (/out of office|vacation|auto-?reply|away/i.test(text)) {
    labels.add("Out of Office");
  }
  if (/meeting|schedule|available|slot|time to meet|interview|call/i.test(text)) {
    labels.add("Meeting Booked");
  }
  if (/interested|sounds good|count me in|i am interested|keen to/i.test(text)) {
    labels.add("Interested");
  }
  if (/unsubscribe|unsubscribe me|spam|buy now|free trial|viagra|click here/i.test(text)) {
    labels.add("Spam");
  }
  if (labels.size === 0) {
    if (/not interested|no thanks|not for us|no thanks/i.test(text)) labels.add("Not Interested");
    else labels.add("Interested");
  }

  const result = Array.from(labels);
  logger.info({ msg: "Classified email", id: email.id, labels: result });
  return result;
}
