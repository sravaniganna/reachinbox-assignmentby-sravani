// index_demo.js
const { Client } = require('@elastic/elasticsearch');
const path = require('path');
const fs = require('fs');

const ELASTIC_NODE = process.env.ELASTIC_NODE || 'http://localhost:9200';
const INDEX = process.env.ELASTIC_INDEX || 'reachinbox-emails';

async function main() {
  const client = new Client({ node: ELASTIC_NODE });
  const dataPath = path.join(__dirname, '..', 'data', 'demo_emails.json');
  if (!fs.existsSync(dataPath)) {
    console.error('Demo data not found at', dataPath);
    process.exit(1);
  }
  const raw = fs.readFileSync(dataPath, 'utf8');
  const docs = JSON.parse(raw);
  const body = [];
  for (const doc of docs) {
    body.push({ index: { _index: INDEX, _id: doc.id } });
    body.push(doc);
  }
  try {
    const exists = await client.indices.exists({ index: INDEX });
    if (!exists) {
      await client.indices.create({ index: INDEX });
      console.log('Created index', INDEX);
    }
    const resp = await client.bulk({ refresh: true, body });
    if (resp.errors) {
      console.error('Errors indexing demo data', resp.items);
    } else {
      console.log('Indexed demo documents:', docs.length);
    }
  } catch (e) {
    console.error('Error indexing demo data', e);
  }
}

main();
