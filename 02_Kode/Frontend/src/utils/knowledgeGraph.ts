/**
 * Pure helpers to normalize Chloros API labels, probabilities, and Knowledge Graph data.
 * No react-native/expo imports so it runs cleanly under Node tests.
 */

export interface KnowledgeGraphItem {
  text: string;
  sources?: string[];
}

export interface ProbabilityEntry {
  label: string;
  displayLabel: string;
  score: number; // clamped 0..1
  percentage: number; // 1 decimal place, 0..100
}

export interface ExtraKnowledgeSection {
  key: string;
  title: string;
  items: KnowledgeGraphItem[];
}

export interface ParsedKnowledgeGraph {
  hasData: boolean;
  diseaseName: string | null;
  plantName: string | null;
  description: string | null;
  symptoms: KnowledgeGraphItem[];
  causes: KnowledgeGraphItem[];
  treatments: KnowledgeGraphItem[];
  preventions: KnowledgeGraphItem[];
  extraSections: ExtraKnowledgeSection[];
}

const KNOWN_KEYS = new Set([
  'penyakit',
  'tanaman',
  'deskripsi',
  'gejala',
  'penyebab',
  'penanganan',
  'pencegahan',
]);

const TITLE_KEYS = ['name', 'nama', 'title', 'label'] as const;
const SOURCE_KEYS = ['sumber', 'source', 'sources', 'referensi'] as const;

export function formatPredictionLabel(label?: string | null): string {
  if (!label || typeof label !== 'string') return '';
  const cleaned = label.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  // Preserve mixed-case labels that already contain uppercase characters
  if (/[A-Z]/.test(cleaned)) {
    return cleaned;
  }

  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function isHealthyLabel(label?: string | null): boolean {
  if (!label || typeof label !== 'string') return false;
  const normalized = label.trim().toLowerCase();
  if (!normalized) return false;
  return normalized.includes('sehat') || normalized.includes('healthy');
}

export function sortProbabilities(
  probabilities?: Record<string, number> | null
): ProbabilityEntry[] {
  if (!probabilities || typeof probabilities !== 'object') return [];

  const entries: ProbabilityEntry[] = [];
  for (const [label, rawValue] of Object.entries(probabilities)) {
    if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) continue;
    const clamped = Math.max(0, Math.min(1, rawValue));
    const percentage = Math.round(clamped * 1000) / 10;
    entries.push({
      label,
      displayLabel: formatPredictionLabel(label),
      score: clamped,
      percentage,
    });
  }

  entries.sort((a, b) => b.score - a.score);
  return entries;
}

export function normalizeListField(value: unknown): string[] {
  if (value === null || value === undefined) return [];

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)];
  }

  if (Array.isArray(value)) {
    const items: string[] = [];
    for (const element of value) {
      items.push(...normalizeListField(element));
    }
    return items;
  }

  if (typeof value === 'object') {
    const items: string[] = [];
    for (const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
      const normalizedValues = normalizeListField(entryValue);
      if (normalizedValues.length > 0) {
        items.push(`${key}: ${normalizedValues.join(', ')}`);
      }
    }
    return items;
  }

  return [];
}

/**
 * Normalizes KG entries into structured items supporting both plain strings
 * and live Chloros KG objects like `{ name: string, sumber?: string[] }`.
 */
export function normalizeKnowledgeItems(value: unknown): KnowledgeGraphItem[] {
  if (value === null || value === undefined) return [];

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [{ text: trimmed }] : [];
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return [{ text: String(value) }];
  }

  if (Array.isArray(value)) {
    const items: KnowledgeGraphItem[] = [];
    for (const element of value) {
      items.push(...normalizeKnowledgeItems(element));
    }
    return items;
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;

    let primaryText: string | null = null;
    let matchedTitleKey: string | null = null;
    for (const key of TITLE_KEYS) {
      const candidate = obj[key];
      if (typeof candidate === 'string' && candidate.trim()) {
        primaryText = candidate.trim();
        matchedTitleKey = key;
        break;
      }
    }

    if (primaryText) {
      const sources: string[] = [];
      for (const sourceKey of SOURCE_KEYS) {
        sources.push(...normalizeListField(obj[sourceKey]));
      }
      const item: KnowledgeGraphItem = { text: primaryText };
      if (sources.length > 0) {
        item.sources = sources;
      }
      return [item];
    }

    const fallback: KnowledgeGraphItem[] = [];
    for (const [key, entryValue] of Object.entries(obj)) {
      if (key === matchedTitleKey) continue;
      const values = normalizeListField(entryValue);
      if (values.length > 0) {
        fallback.push({ text: `${key}: ${values.join(', ')}` });
      }
    }
    return fallback;
  }

  return [];
}

function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function readSingleText(value: unknown): string | null {
  const list = normalizeListField(value);
  if (list.length === 0) return null;
  return list.join(' ');
}

export function parseKnowledgeGraph(
  kg?: Record<string, unknown> | null
): ParsedKnowledgeGraph {
  const empty: ParsedKnowledgeGraph = {
    hasData: false,
    diseaseName: null,
    plantName: null,
    description: null,
    symptoms: [],
    causes: [],
    treatments: [],
    preventions: [],
    extraSections: [],
  };

  if (!kg || typeof kg !== 'object' || Array.isArray(kg)) {
    return empty;
  }

  const diseaseName = readSingleText(kg.penyakit);
  const plantName = readSingleText(kg.tanaman);
  const description = readSingleText(kg.deskripsi);
  const symptoms = normalizeKnowledgeItems(kg.gejala);
  const causes = normalizeKnowledgeItems(kg.penyebab);
  const treatments = normalizeKnowledgeItems(kg.penanganan);
  const preventions = normalizeKnowledgeItems(kg.pencegahan);

  const extraSections: ExtraKnowledgeSection[] = [];
  for (const [key, value] of Object.entries(kg)) {
    if (KNOWN_KEYS.has(key)) continue;
    const items = normalizeKnowledgeItems(value);
    if (items.length === 0) continue;
    extraSections.push({
      key,
      title: humanizeKey(key),
      items,
    });
  }

  const hasData = Boolean(
    diseaseName ||
      plantName ||
      description ||
      symptoms.length > 0 ||
      causes.length > 0 ||
      treatments.length > 0 ||
      preventions.length > 0 ||
      extraSections.length > 0
  );

  return {
    hasData,
    diseaseName,
    plantName,
    description,
    symptoms,
    causes,
    treatments,
    preventions,
    extraSections,
  };
}

export interface HistorySummaryInput {
  status: 'success' | 'low_confidence';
  predicted_label?: string | null;
  candidate_label?: string | null;
  message?: string | null;
  knowledge_graph?: Record<string, unknown> | null;
}

export function getHistorySummaryText(item: HistorySummaryInput): string {
  if (item.status === 'low_confidence') {
    return (
      item.message?.trim() ||
      'Citra kurang jelas atau belum dikenali. Silakan foto ulang.'
    );
  }

  const parsed = parseKnowledgeGraph(item.knowledge_graph);

  if (isHealthyLabel(item.predicted_label)) {
    if (parsed.description) return parsed.description;
    if (parsed.preventions.length > 0) {
      return `Perawatan: ${parsed.preventions[0].text}`;
    }
    return 'Daun terdeteksi dalam kondisi sehat.';
  }

  if (parsed.causes.length > 0) {
    return `Penyebab: ${parsed.causes[0].text}`;
  }
  if (parsed.treatments.length > 0) {
    return `Penanganan: ${parsed.treatments[0].text}`;
  }
  if (parsed.description) {
    return parsed.description;
  }
  return 'Detail Knowledge Graph belum tersedia.';
}
