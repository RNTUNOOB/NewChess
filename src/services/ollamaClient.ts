const OLLAMA_BASE = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
  ? 'http://127.0.0.1:11434'
  : '';

export const PRIMARY_MODEL = 'llama3.2:1b';
export const FALLBACK_MODEL = 'qwen3:8b';
export const CONTEXT_WINDOW = 4096;

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
}

export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaChatOptions {
  num_ctx: number;
  [key: string]: unknown;
}

interface OllamaChatResponse {
  model: string;
  created_at: string;
  message: OllamaChatMessage;
  done: boolean;
}

export interface HealthResult {
  ok: boolean;
  models: OllamaModel[];
  error?: string;
}

export async function checkHealth(): Promise<HealthResult> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return { ok: false, models: [], error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models: OllamaModel[] = (data.models || []).map((m: any) => ({
      name: m.name,
      modified_at: m.modified_at ?? '',
      size: m.size ?? 0,
    }));
    return { ok: true, models };
  } catch (e) {
    return { ok: false, models: [], error: e instanceof Error ? e.message : String(e) };
  }
}

export async function isModelAvailable(modelName: string): Promise<boolean> {
  const { ok, models } = await checkHealth();
  if (!ok) return false;
  return models.some((m) => m.name === modelName || m.name.startsWith(modelName));
}

export async function resolveModel(): Promise<string> {
  const primaryOk = await isModelAvailable(PRIMARY_MODEL);
  if (primaryOk) return PRIMARY_MODEL;
  const fallbackOk = await isModelAvailable(FALLBACK_MODEL);
  if (fallbackOk) return FALLBACK_MODEL;
  return PRIMARY_MODEL;
}

export async function* streamChat(
  messages: OllamaChatMessage[],
  model: string,
  abortSignal: AbortSignal
): AsyncGenerator<string> {
  const timeoutMs = 120000;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const response = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: controller.signal,
    body: JSON.stringify({
      model,
      stream: true,
      options: { num_ctx: CONTEXT_WINDOW },
      messages,
    }),
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      try {
        const parsed: OllamaChatResponse = JSON.parse(trimmed);
        if (parsed.done) return;
        if (parsed.message?.content) {
          yield parsed.message.content;
        }
      } catch {
        // partial JSON chunk — accumulate and retry
        buffer = line + '\n' + buffer;
      }
    }
  }
}

export async function pullModel(modelName: string, abortSignal?: AbortSignal): Promise<void> {
  const response = await fetch(`${OLLAMA_BASE}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: abortSignal,
    body: JSON.stringify({ name: modelName, stream: false }),
  });

  if (!response.ok) {
    throw new Error(`Failed to pull model ${modelName}: ${response.status}`);
  }
}
