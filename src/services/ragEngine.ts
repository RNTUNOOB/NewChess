import { pipeline } from '@xenova/transformers';

let embedder: any = null;

async function getEmbedder() {
  if (!embedder) {
    embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  return embedder;
}

export async function embedText(text: string): Promise<number[]> {
  const emb = await (await getEmbedder())(text, { pooling: 'mean', normalize: true });
  return Array.from(emb.data) as number[];
}

export interface TheoryRawChunk {
  eco_code?: string;
  opening_name?: string;
  concept_tag?: string;
  move_range_start?: number;
  move_range_end?: number;
  text: string;
}

export interface TheoryChunkResult {
  chunk_id: number;
  eco_code: string | null;
  opening_name: string | null;
  concept_tag: string | null;
  move_range_start: number | null;
  move_range_end: number | null;
  text: string;
  distance: number | null;
}

export async function indexTheoryChunks(chunks: TheoryRawChunk[]): Promise<number> {
  const { invoke } = await import('@tauri-apps/api/core');
  let indexed = 0;

  for (const chunk of chunks) {
    const embedding = await embedText(chunk.text);
    const embeddingJson = JSON.stringify(embedding);

    await invoke('index_theory_chunk', {
      ecoCode: chunk.eco_code ?? null,
      openingName: chunk.opening_name ?? null,
      conceptTag: chunk.concept_tag ?? null,
      moveRangeStart: chunk.move_range_start ?? null,
      moveRangeEnd: chunk.move_range_end ?? null,
      text: chunk.text,
      embeddingJson,
    });

    indexed++;
  }

  return indexed;
}

export interface RAGQueryOptions {
  eco_filter?: string;
  top_k?: number;
}

export async function queryRAG(
  query: string,
  options: RAGQueryOptions = {}
): Promise<TheoryChunkResult[]> {
  const { invoke } = await import('@tauri-apps/api/core');
  const queryVec = await embedText(query);
  const embeddingJson = JSON.stringify(queryVec);

  return invoke('query_theory_cmd', {
    embeddingJson,
    ecoFilter: options.eco_filter ?? null,
    topK: options.top_k ?? 3,
  }) as Promise<TheoryChunkResult[]>;
}

export async function countTheoryChunks(): Promise<number> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('count_theory_chunks_cmd') as Promise<number>;
}

export async function deleteTheoryChunks(chunkIds: number[]): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('delete_theory_chunks_cmd', { chunkIds }) as Promise<void>;
}

export async function ensureTheoryStore(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('init_theory_store_cmd');
}
