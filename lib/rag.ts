import { DataAPIClient, type Collection, type Db } from '@datastax/astra-db-ts';
import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';

export const CHAT_MODEL = 'gemini-2.5-flash';
export const EMBEDDING_MODEL = 'gemini-embedding-001';
export const DEFAULT_COLLECTION_NAME = 'fitlogic_knowledge';
export const DEFAULT_TOP_K = 4;
export const MIN_SIMILARITY = 0.55;

export interface KnowledgeDocument {
  _id?: string;
  text: string;
  source: string;
  title: string;
  chunkIndex: number;
  $vector?: number[];
}

export interface RetrievedChunk {
  text: string;
  source: string;
  title: string;
  chunkIndex: number;
  similarity: number;
}

export interface SourceCitation {
  title: string;
  source: string;
  similarity: number;
}

export function getCollectionName(): string {
  return process.env.ASTRA_DB_COLLECTION?.trim() || DEFAULT_COLLECTION_NAME;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GOOGLE_API_KEY?.trim());
}

export function isAstraConfigured(): boolean {
  return Boolean(
    process.env.ASTRA_DB_API_ENDPOINT?.trim() &&
      process.env.ASTRA_DB_APPLICATION_TOKEN?.trim()
  );
}

let cachedGenAI: GoogleGenerativeAI | null = null;
let cachedGenAIKey: string | null = null;

export function getGenAI(): GoogleGenerativeAI {
  const apiKey = process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Missing GOOGLE_API_KEY environment variable.');
  }
  if (!cachedGenAI || cachedGenAIKey !== apiKey) {
    cachedGenAI = new GoogleGenerativeAI(apiKey);
    cachedGenAIKey = apiKey;
  }
  return cachedGenAI;
}

let cachedDb: Db | null = null;
let cachedDbKey: string | null = null;

export function getAstraDb(): Db {
  const endpoint = process.env.ASTRA_DB_API_ENDPOINT?.trim();
  const token = process.env.ASTRA_DB_APPLICATION_TOKEN?.trim();
  const keyspace =
    process.env.ASTRA_DB_KEYSPACE?.trim() ||
    process.env.ASTRA_DB_NAMESPACE?.trim() ||
    undefined;

  if (!endpoint || !token) {
    throw new Error(
      'Missing ASTRA_DB_API_ENDPOINT or ASTRA_DB_APPLICATION_TOKEN environment variables.'
    );
  }

  const cacheKey = `${endpoint}::${keyspace ?? ''}`;
  if (!cachedDb || cachedDbKey !== cacheKey) {
    const client = new DataAPIClient(token);
    cachedDb = keyspace ? client.db(endpoint, { keyspace }) : client.db(endpoint);
    cachedDbKey = cacheKey;
  }
  return cachedDb;
}

export function getKnowledgeCollection(): Collection<KnowledgeDocument> {
  return getAstraDb().collection<KnowledgeDocument>(getCollectionName());
}

export async function embedText(
  text: string,
  taskType: TaskType = TaskType.RETRIEVAL_QUERY,
  title?: string
): Promise<number[]> {
  const model = getGenAI().getGenerativeModel({ model: EMBEDDING_MODEL });
  const response = await model.embedContent({
    content: { role: 'user', parts: [{ text }] },
    taskType,
    ...(title ? { title } : {}),
  });

  const values = response.embedding?.values;
  if (!values || values.length === 0) {
    throw new Error(`Embedding API returned an empty vector for model "${EMBEDDING_MODEL}".`);
  }
  return values;
}

export async function retrieveRelevantContext(
  query: string,
  topK: number = DEFAULT_TOP_K,
  minSimilarity: number = MIN_SIMILARITY
): Promise<RetrievedChunk[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const queryVector = await embedText(trimmed, TaskType.RETRIEVAL_QUERY);
  const collection = getKnowledgeCollection();

  const cursor = collection.find(
    {},
    {
      sort: { $vector: queryVector },
      limit: topK,
      includeSimilarity: true,
      projection: {
        text: 1,
        source: 1,
        title: 1,
        chunkIndex: 1,
      },
    }
  );

  const docs = await cursor.toArray();

  return docs
    .map((doc) => ({
      text: doc.text,
      source: doc.source,
      title: doc.title,
      chunkIndex: doc.chunkIndex,
      similarity: typeof doc.$similarity === 'number' ? doc.$similarity : 0,
    }))
    .filter((chunk) => chunk.text && chunk.similarity >= minSimilarity);
}

export function dedupeSources(chunks: RetrievedChunk[]): SourceCitation[] {
  const bySource = new Map<string, SourceCitation>();

  for (const chunk of chunks) {
    const existing = bySource.get(chunk.source);
    if (!existing || chunk.similarity > existing.similarity) {
      bySource.set(chunk.source, {
        title: chunk.title,
        source: chunk.source,
        similarity: Number(chunk.similarity.toFixed(3)),
      });
    }
  }

  return Array.from(bySource.values()).sort((a, b) => b.similarity - a.similarity);
}

export function formatContextForPrompt(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return 'No closely matching excerpts were found in the FitLogic knowledge base.';
  }

  return chunks
    .map((chunk, index) => {
      const score = `${Math.round(chunk.similarity * 100)}%`;
      return [
        `### [Source ${index + 1}] ${chunk.title} (${chunk.source}, relevance: ${score})`,
        chunk.text.trim(),
      ].join('\n');
    })
    .join('\n\n---\n\n');
}
