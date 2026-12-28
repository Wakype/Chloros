/**
 * HTTP Client untuk Chloros Orchestrator API.
 * Menggunakan native fetch API (tanpa axios) sesuai panduan Expo SDK 58.
 * Pure TypeScript (tanpa import react-native/expo) agar bisa diuji langsung di Node.
 */

export const DEFAULT_CHLOROS_API_URL = 'https://chloros.swakarsa.my.id';
const DEFAULT_PREDICT_TIMEOUT_MS = 30000;
const DEFAULT_HEALTH_TIMEOUT_MS = 12000;

export type PredictionProbabilities = Record<string, number>;
export type KnowledgeGraphData = Record<string, unknown>;

export interface PredictionSuccessResponse {
  status: 'success';
  predicted_label: string;
  confidence: number;
  probabilities: PredictionProbabilities;
  knowledge_graph: KnowledgeGraphData | null;
}

export interface PredictionLowConfidenceResponse {
  status: 'low_confidence';
  predicted_label: null;
  candidate_label: string;
  confidence: number;
  message: string;
  probabilities: PredictionProbabilities;
  knowledge_graph: null;
  /** Set when the photo was rejected for blur; `confidence` is then not meaningful. */
  reason?: 'blurry';
}

export type PredictionApiResponse =
  | PredictionSuccessResponse
  | PredictionLowConfidenceResponse;

export interface PredictionErrorResult {
  status: 'error';
  httpStatus: number;
  detail: string;
}

export type AnalysisResult = PredictionApiResponse | PredictionErrorResult;

export interface ApiHealthStatus {
  ok: boolean;
  statusText: string;
  checkedAt: string;
}

export interface FormDataBytesPart {
  name: string;
  type: string;
  bytes: () => Promise<Uint8Array>;
}

export type FormDataFilePart = Blob | FormDataBytesPart;

export type UploadFileResolver = (
  imageUri: string,
  meta: { filename: string; mimeType: string }
) => Promise<FormDataFilePart>;

let uploadFileResolver: UploadFileResolver | null = null;

/**
 * Registers a platform-specific file resolver for multipart `FormData` uploads.
 * On native Expo SDK 58, `expo/fetch` requires a `Blob` or `{ name, type, bytes() }`
 * object rather than React Native's legacy `{ uri, name, type }` descriptor.
 */
export function setUploadFileResolver(resolver: UploadFileResolver | null): void {
  uploadFileResolver = resolver;
}

export interface AnalyzeLeafOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class ChlorosApiError extends Error {
  readonly httpStatus: number;
  readonly detail: string;

  constructor(httpStatus: number, detail: string) {
    super(detail);
    this.name = 'ChlorosApiError';
    this.httpStatus = httpStatus;
    this.detail = detail;
  }
}

export function getChlorosBaseUrl(override?: string): string {
  const raw =
    override ||
    process.env.EXPO_PUBLIC_API_URL ||
    DEFAULT_CHLOROS_API_URL;
  return raw.replace(/\/+$/, '');
}

function inferImageMeta(imageUri: string): { filename: string; mimeType: string } {
  const lower = imageUri.toLowerCase();
  if (lower.startsWith('data:image/png') || lower.endsWith('.png')) {
    return { filename: 'leaf_scan.png', mimeType: 'image/png' };
  }
  return { filename: 'leaf_scan.jpg', mimeType: 'image/jpeg' };
}

function getFallbackErrorDetail(httpStatus: number): string {
  switch (httpStatus) {
    case 400:
      return 'Foto daun tidak valid atau format tidak didukung. Gunakan JPG, JPEG, atau PNG.';
    case 413:
      return 'Ukuran file foto melebihi batas maksimum 10 MB.';
    case 500:
      return 'Terjadi kesalahan pada server. Silakan coba lagi nanti.';
    case 502:
      return 'Gagal terhubung ke layanan klasifikasi atau Knowledge Graph.';
    case 504:
      return 'Layanan klasifikasi melewati batas waktu. Silakan coba lagi.';
    default:
      return httpStatus > 500
        ? 'Server sedang tidak aktif. Silakan coba lagi nanti.'
        : `Permintaan tidak dapat diproses (HTTP ${httpStatus}).`;
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  // 5xx bodies may come from the hosting proxy (e.g. Cloudflare) in English, so
  // only client errors (4xx) show the server's own `detail`.
  if (response.status >= 500) return getFallbackErrorDetail(response.status);

  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body?.detail === 'string' && body.detail.trim()) {
      return body.detail.trim();
    }
  } catch {
    // Non-JSON response body
  }
  return getFallbackErrorDetail(response.status);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function normalizeProbabilities(raw: unknown): PredictionProbabilities | null {
  if (!isPlainObject(raw)) return null;
  const out: PredictionProbabilities = {};
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
    }
  }
  return out;
}

/**
 * Normalizes both the OpenAPI spec shape (`status: "success" | "low_confidence"`)
 * and the live Chloros server shapes: flat `status: 200`, and the envelope
 * `{ status: 200, data: { status: "success", ... } }` the live server returns
 * for successful predictions.
 */
export function normalizePredictionResponse(
  input: unknown
): PredictionApiResponse | null {
  if (!isPlainObject(input)) return null;

  const raw =
    isPlainObject(input.data) && input.confidence === undefined
      ? input.data
      : input;

  const probs = normalizeProbabilities(raw.probabilities);
  if (typeof raw.confidence !== 'number' || !Number.isFinite(raw.confidence) || !probs) {
    return null;
  }

  const isLowConfidence =
    raw.status === 'low_confidence' ||
    (raw.predicted_label === null && typeof raw.candidate_label === 'string');

  if (isLowConfidence) {
    if (typeof raw.candidate_label !== 'string') return null;
    const message =
      typeof raw.message === 'string' && raw.message.trim()
        ? raw.message.trim()
        : 'Citra kurang jelas atau tidak dikenali. Silakan foto ulang.';

    return {
      status: 'low_confidence',
      predicted_label: null,
      candidate_label: raw.candidate_label,
      confidence: raw.confidence,
      message,
      probabilities: probs,
      knowledge_graph: null,
      ...(raw.reason === 'blurry' ? { reason: 'blurry' as const } : {}),
    };
  }

  const isSuccess =
    raw.status === 'success' || raw.status === 200 || raw.status === 'ok';

  if (isSuccess && typeof raw.predicted_label === 'string') {
    const knowledgeGraph = isPlainObject(raw.knowledge_graph)
      ? raw.knowledge_graph
      : null;

    return {
      status: 'success',
      predicted_label: raw.predicted_label,
      confidence: raw.confidence,
      probabilities: probs,
      knowledge_graph: knowledgeGraph,
    };
  }

  return null;
}

async function buildLeafFormData(
  imageUri: string,
  fetchImpl: typeof fetch
): Promise<FormData> {
  const formData = new FormData();
  const { filename, mimeType } = inferImageMeta(imageUri);

  if (uploadFileResolver) {
    const part = await uploadFileResolver(imageUri, { filename, mimeType });
    if (part instanceof Blob) {
      formData.append('leaf_img', part, filename);
    } else {
      formData.append('leaf_img', part as unknown as Blob);
    }
    return formData;
  }

  // Fallback on Web when no resolver is registered
  if (imageUri.startsWith('blob:') || imageUri.startsWith('data:')) {
    const blobResponse = await fetchImpl(imageUri);
    const blob = await blobResponse.blob();
    formData.append('leaf_img', blob, filename);
    return formData;
  }

  // Fallback descriptor (used in Node unit tests or legacy RN fetch)
  formData.append('leaf_img', {
    uri: imageUri,
    name: filename,
    type: mimeType,
  } as unknown as Blob);

  return formData;
}

/**
 * Mengirim citra daun ke `POST /api/predict` (field: `leaf_img`).
 */
export async function analyzeLeafImage(
  imageUri: string,
  options: AnalyzeLeafOptions = {}
): Promise<PredictionApiResponse> {
  const cleanUri = imageUri?.trim();
  if (!cleanUri) {
    throw new ChlorosApiError(400, 'leaf_img wajib diisi!');
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = getChlorosBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_PREDICT_TIMEOUT_MS;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const formData = await buildLeafFormData(cleanUri, fetchImpl);

    // Do NOT set Content-Type manually so fetch attaches the multipart boundary
    const response = await fetchImpl(`${baseUrl}/api/predict`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await parseErrorDetail(response);
      throw new ChlorosApiError(response.status, detail);
    }

    const rawData: unknown = await response.json();
    const normalized = normalizePredictionResponse(rawData);
    if (!normalized) {
      throw new ChlorosApiError(
        502,
        'Format respons dari layanan klasifikasi tidak sesuai.'
      );
    }

    return normalized;
  } catch (error) {
    if (error instanceof ChlorosApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ChlorosApiError(
        504,
        'Layanan klasifikasi melewati batas waktu. Silakan coba lagi.'
      );
    }
    if (error instanceof Error && error.message.trim()) {
      const isNetworkMessage =
        /network|fetch|failed to fetch|load failed|connection|dns|timeout|offline/i.test(
          error.message
        );
      console.warn('[ChlorosAPI] predict failed:', error);
      if (!isNetworkMessage) {
        throw new ChlorosApiError(
          0,
          `Gagal menyiapkan atau mengirim foto daun: ${error.message}`
        );
      }
    }
    throw new ChlorosApiError(
      0,
      'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Mengecek kesiapan Orchestrator API melalui `GET /api/health`.
 */
export async function checkApiHealth(
  options: AnalyzeLeafOptions = {}
): Promise<ApiHealthStatus> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = getChlorosBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_HEALTH_TIMEOUT_MS;
  const checkedAt = new Date().toISOString();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        statusText: `HTTP ${response.status}`,
        checkedAt,
      };
    }

    const payload = (await response.json()) as { status?: unknown };
    const isOk = payload?.status === 'ok';
    return {
      ok: isOk,
      statusText: isOk ? 'ok' : String(payload?.status ?? 'unknown'),
      checkedAt,
    };
  } catch {
    return {
      ok: false,
      statusText: 'unreachable',
      checkedAt,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
