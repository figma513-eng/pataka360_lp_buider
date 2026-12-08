import type { AiProviderType } from '../../types/ecosystem.ts';
import { readResponseTextWithCap, safeFetch, SsrfBlockedError } from '../ssrfGuard.ts';

const DEFAULT_PROVIDER_BASES: Record<AiProviderType, string> = {
  gemini: 'https://generativelanguage.googleapis.com',
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  custom: '',
};

const KNOWN_PROVIDER_HOSTS: Record<Exclude<AiProviderType, 'custom'>, string[]> = {
  gemini: ['generativelanguage.googleapis.com'],
  openai: ['api.openai.com'],
  anthropic: ['api.anthropic.com'],
  openrouter: ['openrouter.ai'],
};

export function resolveProviderBaseUrl(providerType: AiProviderType, customBaseUrl?: string): string {
  const candidate = String(customBaseUrl || '').trim().replace(/\/+$/, '');
  if (!candidate) {
    if (providerType === 'custom') {
      throw new Error('Base URL wajib diisi untuk provider custom.');
    }
    return DEFAULT_PROVIDER_BASES[providerType];
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Format Base URL provider AI tidak valid.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Base URL provider AI wajib menggunakan HTTPS.');
  }

  if (providerType !== 'custom') {
    const allowedHosts = KNOWN_PROVIDER_HOSTS[providerType];
    if (!allowedHosts.includes(parsed.hostname.toLowerCase())) {
      throw new Error(
        `Host ${parsed.hostname} tidak sesuai untuk provider ${providerType}. Gunakan tipe "custom" untuk endpoint khusus.`
      );
    }
  }

  return candidate;
}

export async function testAiProviderConnection(params: {
  providerType: AiProviderType;
  baseUrl?: string;
  apiKey: string;
  model?: string;
}): Promise<{ ok: boolean; statusCode: number; message: string; modelsCount?: number }> {
  const baseUrl = resolveProviderBaseUrl(params.providerType, params.baseUrl);
  const apiKey = String(params.apiKey || '').trim();
  if (!apiKey) {
    return { ok: false, statusCode: 400, message: 'API key belum diisi.' };
  }

  let targetUrl = '';
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (params.providerType === 'gemini') {
    targetUrl = `${baseUrl}/v1beta/models?pageSize=5`;
    headers['x-goog-api-key'] = apiKey;
  } else if (params.providerType === 'anthropic') {
    targetUrl = `${baseUrl}/models`;
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    targetUrl = `${baseUrl}/models`;
    headers.Authorization = `Bearer ${apiKey}`;
  }

  try {
    const { response } = await safeFetch(targetUrl, {
      method: 'GET',
      headers,
      timeoutMs: 8000,
      maxRedirects: 2,
    });
    const text = await readResponseTextWithCap(response, 512 * 1024);
    if (!response.ok) {
      let errMsg = `Provider mengembalikan status HTTP ${response.status}.`;
      try {
        const parsed = JSON.parse(text) as { error?: { message?: string } | string };
        if (typeof parsed.error === 'string' && parsed.error) errMsg = parsed.error;
        else if (parsed.error && typeof parsed.error === 'object' && parsed.error.message) {
          errMsg = parsed.error.message;
        }
      } catch {
        // ignore JSON parse errors
      }
      return {
        ok: false,
        statusCode: response.status,
        message: errMsg.slice(0, 240),
      };
    }

    let modelsCount: number | undefined;
    try {
      const parsed = JSON.parse(text) as { models?: unknown[]; data?: unknown[] };
      if (Array.isArray(parsed.models)) modelsCount = parsed.models.length;
      else if (Array.isArray(parsed.data)) modelsCount = parsed.data.length;
    } catch {
      // ignore
    }

    return {
      ok: true,
      statusCode: response.status,
      message: 'Koneksi ke provider AI berhasil diverifikasi.',
      modelsCount,
    };
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      return { ok: false, statusCode: 400, message: err.message };
    }
    return {
      ok: false,
      statusCode: 502,
      message: err instanceof Error ? err.message.slice(0, 200) : 'Gagal terhubung ke provider AI.',
    };
  }
}

export type DesignAiActionType =
  | 'generate_image'
  | 'generate_background'
  | 'edit_image'
  | 'enhance_image'
  | 'image_variations'
  | 'assistant_copy';

export async function executeDesignAiAction(params: {
  providerType: AiProviderType;
  baseUrl?: string;
  apiKey: string;
  model: string;
  action: DesignAiActionType;
  prompt: string;
  context?: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  providerType: AiProviderType;
  model: string;
  text?: string;
  imageBase64?: string;
  mimeType?: string;
  error?: string;
}> {
  const baseUrl = resolveProviderBaseUrl(params.providerType, params.baseUrl);
  const apiKey = String(params.apiKey || '').trim();
  const prompt = String(params.prompt || '').trim();
  const model = String(params.model || '').trim() || 'gemini-2.5-flash';

  if (!prompt) {
    return {
      ok: false,
      providerType: params.providerType,
      model,
      error: 'Prompt wajib diisi.',
    };
  }

  const systemGuide =
    params.action === 'assistant_copy'
      ? 'Anda adalah asisten kreatif IDEA Design berbahasa Indonesia natural dengan sapaan "kak". Berikan saran copywriting, warna, atau layout yang ringkas dan langsung bisa diterapkan.'
      : `Anda adalah asisten kreatif IDEA Design. Tugas: ${params.action}. Jawab dengan hasil kreatif siap pakai.`;

  try {
    if (params.providerType === 'gemini') {
      const endpoint = `${baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const bodyPayload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemGuide}\n\nPermintaan pengguna:\n${prompt}` }],
          },
        ],
      };
      const { response } = await safeFetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(bodyPayload),
        timeoutMs: 25000,
        maxRedirects: 2,
      });
      const text = await readResponseTextWithCap(response, 8 * 1024 * 1024);
      if (!response.ok) {
        return {
          ok: false,
          providerType: params.providerType,
          model,
          error: `Provider Gemini menolak permintaan (HTTP ${response.status}).`,
        };
      }
      const parsed = JSON.parse(text) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: string;
              inlineData?: { data?: string; mimeType?: string };
            }>;
          };
        }>;
      };
      const parts = parsed.candidates?.[0]?.content?.parts ?? [];
      const textOut = parts
        .map((p) => p.text)
        .filter(Boolean)
        .join('\n')
        .trim();
      const imagePart = parts.find((p) => p.inlineData?.data);
      return {
        ok: true,
        providerType: params.providerType,
        model,
        text: textOut || undefined,
        imageBase64: imagePart?.inlineData?.data,
        mimeType: imagePart?.inlineData?.mimeType,
      };
    }

    if (params.providerType === 'anthropic') {
      const { response } = await safeFetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: systemGuide,
          messages: [{ role: 'user', content: prompt }],
        }),
        timeoutMs: 25000,
        maxRedirects: 2,
      });
      const text = await readResponseTextWithCap(response, 2 * 1024 * 1024);
      if (!response.ok) {
        return {
          ok: false,
          providerType: params.providerType,
          model,
          error: `Provider Anthropic menolak permintaan (HTTP ${response.status}).`,
        };
      }
      const parsed = JSON.parse(text) as { content?: Array<{ text?: string }> };
      return {
        ok: true,
        providerType: params.providerType,
        model,
        text: (parsed.content || [])
          .map((c) => c.text)
          .filter(Boolean)
          .join('\n')
          .trim(),
      };
    }

    // OpenAI / OpenRouter / OpenAI-compatible custom
    const isImageAction =
      params.action === 'generate_image' || params.action === 'generate_background';
    if (isImageAction && params.providerType === 'openai' && model.includes('image')) {
      const { response } = await safeFetch(`${baseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          prompt,
          size: '1024x1024',
          response_format: 'b64_json',
        }),
        timeoutMs: 30000,
        maxRedirects: 2,
      });
      const text = await readResponseTextWithCap(response, 10 * 1024 * 1024);
      if (!response.ok) {
        return {
          ok: false,
          providerType: params.providerType,
          model,
          error: `Provider OpenAI Images menolak permintaan (HTTP ${response.status}).`,
        };
      }
      const parsed = JSON.parse(text) as { data?: Array<{ b64_json?: string }> };
      return {
        ok: true,
        providerType: params.providerType,
        model,
        imageBase64: parsed.data?.[0]?.b64_json,
        mimeType: 'image/png',
      };
    }

    const { response } = await safeFetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemGuide },
          { role: 'user', content: prompt },
        ],
      }),
      timeoutMs: 25000,
      maxRedirects: 2,
    });
    const text = await readResponseTextWithCap(response, 2 * 1024 * 1024);
    if (!response.ok) {
      return {
        ok: false,
        providerType: params.providerType,
        model,
        error: `Provider AI menolak permintaan (HTTP ${response.status}).`,
      };
    }
    const parsed = JSON.parse(text) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return {
      ok: true,
      providerType: params.providerType,
      model,
      text: parsed.choices?.[0]?.message?.content?.trim() || '',
    };
  } catch (err) {
    return {
      ok: false,
      providerType: params.providerType,
      model,
      error: err instanceof Error ? err.message.slice(0, 220) : 'Eksekusi AI gagal.',
    };
  }
}
