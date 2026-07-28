/**
 * Splits long text into overlapping chunks suitable for embedding.
 *
 * Overlap matters: without it, a sentence that gets cut exactly at a chunk
 * boundary loses context on both sides. ~15% overlap is a common default.
 */
export function chunkText(text: string, chunkSize = 800, overlapRatio = 0.15): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const overlap = Math.floor(chunkSize * overlapRatio);
  const step = chunkSize - overlap;
  const chunks: string[] = [];

  for (let start = 0; start < words.length; start += step) {
    const chunk = words.slice(start, start + chunkSize).join(' ');
    if (chunk.trim()) chunks.push(chunk);
    if (start + chunkSize >= words.length) break;
  }

  return chunks;
}
