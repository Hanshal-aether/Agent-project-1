import { ChromaClient, CloudClient } from 'chromadb';
import { chunkText } from './chunk.ts';
import { embedBatch, embedOne } from './embed.ts';

// Two modes, chosen automatically:
// - Local dev (Codespaces): `npm run chroma` running on localhost:8000
// - Production: Chroma Cloud, once CHROMA_API_KEY is set as an env var
const client = process.env.CHROMA_API_KEY
  ? new CloudClient({
      apiKey: process.env.CHROMA_API_KEY,
      tenant: process.env.CHROMA_TENANT,
      database: process.env.CHROMA_DATABASE,
    })
  : new ChromaClient({
      host: process.env.CHROMA_HOST ?? 'localhost',
      port: process.env.CHROMA_PORT ? Number(process.env.CHROMA_PORT) : 8000,
      ssl: false,
    });

export function collectionNameFor(domain: string) {
  // Chroma collection names must be alphanumeric + underscores/hyphens only.
  return `company_${domain.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/**
 * Chunks + embeds + stores a company's website text in its own Chroma collection.
 * Safe to call again later — clears and re-adds so re-research doesn't duplicate chunks.
 */
export async function indexCompanyText(domain: string, sourceUrl: string, text: string) {
  const chunks = chunkText(text);
  if (chunks.length === 0) return { chunksIndexed: 0 };

  const name = collectionNameFor(domain);
  // Reset the collection each time so re-researching doesn't pile up stale duplicates.
  await client.deleteCollection({ name }).catch(() => {}); // ok if it didn't exist yet
  // embeddingFunction: null — we supply our own Gemini-based vectors below, so
  // Chroma shouldn't try to generate embeddings itself.
  const collection = await client.getOrCreateCollection({ name, embeddingFunction: null });

  const vectors = await embedBatch(chunks);

  await collection.add({
    ids: chunks.map((_, i) => `${domain}-${i}`),
    embeddings: vectors,
    documents: chunks,
    metadatas: chunks.map(() => ({ domain, sourceUrl })),
  });

  return { chunksIndexed: chunks.length };
}

/**
 * Retrieves the most relevant chunks for a given company + query (e.g. the
 * research angle) — this is the "R" in RAG.
 */
export async function retrieveRelevantChunks(domain: string, query: string, topK = 4): Promise<string[]> {
  const name = collectionNameFor(domain);
  let collection;
  try {
    collection = await client.getCollection({ name });
  } catch {
    return []; // nothing indexed yet for this company
  }

  const queryVector = await embedOne(query);
  const result = await collection.query({
    queryEmbeddings: [queryVector],
    nResults: topK,
  });

  return (result.documents?.[0] ?? []).filter((d): d is string => Boolean(d));
}
