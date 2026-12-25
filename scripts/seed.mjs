import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import { DataAPIClient } from '@datastax/astra-db-ts';
import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

// Load .env.local first, then fall back to .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const EMBEDDING_MODEL = 'gemini-embedding-001';
const DEFAULT_COLLECTION_NAME = 'fitlogic_knowledge';
const KNOWLEDGE_DIR = path.resolve(process.cwd(), 'knowledge');
const CHUNK_SIZE = 900;
const CHUNK_OVERLAP = 150;
const INSERT_BATCH_SIZE = 20;

const requiredEnv = [
  'GOOGLE_API_KEY',
  'ASTRA_DB_API_ENDPOINT',
  'ASTRA_DB_APPLICATION_TOKEN',
];

const missingEnv = requiredEnv.filter((key) => !process.env[key]?.trim());
if (missingEnv.length > 0) {
  console.error(
    `❌ Missing required environment variable(s): ${missingEnv.join(', ')}\n` +
      '   Add them to .env.local before running "npm run seed".'
  );
  process.exit(1);
}

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY.trim();
const ASTRA_DB_API_ENDPOINT = process.env.ASTRA_DB_API_ENDPOINT.trim();
const ASTRA_DB_APPLICATION_TOKEN = process.env.ASTRA_DB_APPLICATION_TOKEN.trim();
const ASTRA_DB_KEYSPACE =
  process.env.ASTRA_DB_KEYSPACE?.trim() ||
  process.env.ASTRA_DB_NAMESPACE?.trim() ||
  undefined;
const ASTRA_DB_COLLECTION =
  process.env.ASTRA_DB_COLLECTION?.trim() || DEFAULT_COLLECTION_NAME;

const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
const embeddingModel = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });

const astraClient = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = ASTRA_DB_KEYSPACE
  ? astraClient.db(ASTRA_DB_API_ENDPOINT, { keyspace: ASTRA_DB_KEYSPACE })
  : astraClient.db(ASTRA_DB_API_ENDPOINT);

function extractTitle(content, fallbackFilename) {
  const match = content.match(/^#\s+(.+)$/m);
  if (match?.[1]) return match[1].trim();
  return fallbackFilename
    .replace(/\.md$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function embedDocumentWithRetry(text, title, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await embeddingModel.embedContent({
        content: { role: 'user', parts: [{ text }] },
        taskType: TaskType.RETRIEVAL_DOCUMENT,
        title,
      });
      const values = response.embedding?.values;
      if (!values || values.length === 0) {
        throw new Error(`Empty embedding returned for "${title}"`);
      }
      return values;
    } catch (error) {
      if (attempt === maxRetries) throw error;
      const delayMs = attempt * 1500;
      console.warn(
        `   ⚠️ Embedding failed (attempt ${attempt}/${maxRetries}), retrying in ${delayMs}ms...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function ensureCollection(dimension) {
  const existing = await db.listCollections({ nameOnly: true });
  if (existing.includes(ASTRA_DB_COLLECTION)) {
    const collection = db.collection(ASTRA_DB_COLLECTION);
    const info = await collection.options();
    const existingDim = info?.vector?.dimension;

    if (typeof existingDim === 'number' && existingDim !== dimension) {
      throw new Error(
        `Collection "${ASTRA_DB_COLLECTION}" already exists with vector dimension ${existingDim}, ` +
          `but "${EMBEDDING_MODEL}" produced dimension ${dimension}. ` +
          'Delete the collection in Astra DB or set a new ASTRA_DB_COLLECTION name.'
      );
    }

    console.log(
      `📦 Using existing Astra DB collection "${ASTRA_DB_COLLECTION}" (dimension: ${existingDim ?? 'unknown'}).`
    );
    return collection;
  }

  console.log(
    `🆕 Creating Astra DB collection "${ASTRA_DB_COLLECTION}" (dimension: ${dimension}, metric: cosine)...`
  );
  return db.createCollection(ASTRA_DB_COLLECTION, {
    vector: {
      dimension,
      metric: 'cosine',
    },
  });
}

async function main() {
  console.log('🚀 Starting FitLogic RAG ingestion...');

  const entries = await fs.readdir(KNOWLEDGE_DIR, { withFileTypes: true });
  const markdownFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort();

  if (markdownFiles.length === 0) {
    throw new Error(`No .md files found in ${KNOWLEDGE_DIR}`);
  }

  console.log(`📚 Found ${markdownFiles.length} knowledge file(s): ${markdownFiles.join(', ')}`);

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: CHUNK_SIZE,
    chunkOverlap: CHUNK_OVERLAP,
    separators: ['\n## ', '\n### ', '\n\n', '\n', ' ', ''],
  });

  const chunks = [];
  for (const filename of markdownFiles) {
    const filePath = path.join(KNOWLEDGE_DIR, filename);
    const raw = await fs.readFile(filePath, 'utf8');
    const title = extractTitle(raw, filename);
    const splitTexts = await splitter.splitText(raw);

    splitTexts.forEach((text, chunkIndex) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      chunks.push({
        source: filename,
        title,
        chunkIndex,
        // Prefix title for richer semantic matching while keeping clean text for display
        embeddingText: `${title}\n\n${cleaned}`,
        text: cleaned,
      });
    });
  }

  console.log(`✂️  Split documents into ${chunks.length} chunks.`);

  const documents = [];
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const vector = await embedDocumentWithRetry(chunk.embeddingText, chunk.title);
    documents.push({
      _id: `${chunk.source.replace(/\.md$/i, '')}__${chunk.chunkIndex}`,
      source: chunk.source,
      title: chunk.title,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      $vector: vector,
    });
    if ((i + 1) % 5 === 0 || i + 1 === chunks.length) {
      console.log(`   🧠 Embedded ${i + 1}/${chunks.length} chunks`);
    }
  }

  const vectorDimension = documents[0].$vector.length;
  const collection = await ensureCollection(vectorDimension);

  console.log('🧹 Clearing previous documents so re-seeding stays idempotent...');
  await collection.deleteMany({});

  console.log(`⬆️  Uploading ${documents.length} vectors to Astra DB...`);
  for (let i = 0; i < documents.length; i += INSERT_BATCH_SIZE) {
    const batch = documents.slice(i, i + INSERT_BATCH_SIZE);
    await collection.insertMany(batch);
  }

  console.log(
    `✅ Done! Seeded ${documents.length} chunks into Astra DB collection "${ASTRA_DB_COLLECTION}" (dim=${vectorDimension}).`
  );
}

main().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});
