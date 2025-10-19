import { Client } from "@elastic/elasticsearch";
import { logger } from "../utils/logger";
import { Email } from "../models/Email";

const ELASTIC_NODE = process.env.ELASTIC_NODE || "http://localhost:9200";
const INDEX = process.env.ELASTIC_INDEX || "reachinbox-emails";

const client = new Client({ node: ELASTIC_NODE });

export async function ensureIndex() {
  try {
    const exists = await client.indices.exists({ index: INDEX });
    if (!exists) {
      await client.indices.create({
        index: INDEX,
        body: {
          mappings: {
            properties: {
              accountId: { type: "keyword" },
              folder: { type: "keyword" },
              from: { type: "text" },
              to: { type: "keyword" },
              subject: { type: "text" },
              date: { type: "date" },
              text: { type: "text" },
              labels: { type: "keyword" }
            }
          }
        }
      });
      logger.info("Created Elasticsearch index", { index: INDEX });
    } else {
      logger.info("Elasticsearch index exists", { index: INDEX });
    }
  } catch (e) {
    logger.error("Error ensuring index", { err: (e as any).toString() });
  }
}

export async function indexEmail(email: Email) {
  try {
    await client.index({
      index: INDEX,
      id: email.id,
      document: email
    });
    await client.indices.refresh({ index: INDEX });
    logger.info("Indexed email", { id: email.id, subject: email.subject });
  } catch (e) {
    logger.error("Error indexing email", { err: (e as any).toString() });
  }
}

export async function searchEmails(query: {
  q?: string;
  accountId?: string;
  folder?: string;
  size?: number;
  from?: number;
}) {
  const body: any = {
    query: {
      bool: {
        must: [],
        filter: []
      }
    },
    sort: [{ date: { order: "desc" } }]
  };

  if (query.q) {
    body.query.bool.must.push({
      multi_match: {
        query: query.q,
        fields: ["subject^3", "text", "from", "to"],
        fuzziness: "AUTO"
      }
    });
  } else {
    body.query.bool.must.push({ match_all: {} });
  }

  if (query.accountId) body.query.bool.filter.push({ term: { accountId: query.accountId } });
  if (query.folder) body.query.bool.filter.push({ term: { folder: query.folder } });

  const resp = await client.search({
    index: INDEX,
    size: query.size || 25,
    from: query.from || 0,
    body
  });

  const hits = resp.hits.hits.map((h: any) => h._source as Email);
  return { total: resp.hits.total, hits };
}
