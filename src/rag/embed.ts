import { embed, embedMany } from 'ai';
import { google } from '@ai-sdk/google';

const EMBEDDING_MODEL = google.textEmbeddingModel('gemini-embedding-001');

export async function embedOne(text: string): Promise<number[]> {
  const { embedding } = await embed({ model: EMBEDDING_MODEL, value: text });
  return embedding;
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const { embeddings } = await embedMany({ model: EMBEDDING_MODEL, values: texts });
  return embeddings;
}
