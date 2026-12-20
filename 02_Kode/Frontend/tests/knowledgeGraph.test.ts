import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatPredictionLabel,
  getHistorySummaryText,
  isHealthyLabel,
  normalizeKnowledgeItems,
  normalizeListField,
  parseKnowledgeGraph,
  sortProbabilities,
} from '../src/utils/knowledgeGraph';

describe('formatPredictionLabel', () => {
  it('formats snake_case and kebab-case labels into Title Case', () => {
    assert.equal(formatPredictionLabel('bercak_daun'), 'Bercak Daun');
    assert.equal(formatPredictionLabel('hawar-daun'), 'Hawar Daun');
    assert.equal(formatPredictionLabel('sehat'), 'Sehat');
  });

  it('preserves already capitalized labels and handles empty input', () => {
    assert.equal(formatPredictionLabel('Bercak Daun'), 'Bercak Daun');
    assert.equal(formatPredictionLabel('Common Rust'), 'Common Rust');
    assert.equal(formatPredictionLabel(null), '');
    assert.equal(formatPredictionLabel(undefined), '');
    assert.equal(formatPredictionLabel(''), '');
  });
});

describe('isHealthyLabel', () => {
  it('detects healthy labels case-insensitively', () => {
    assert.equal(isHealthyLabel('Sehat'), true);
    assert.equal(isHealthyLabel('sehat'), true);
    assert.equal(isHealthyLabel('Daun Sehat'), true);
    assert.equal(isHealthyLabel('healthy'), true);
    assert.equal(isHealthyLabel('Healthy Leaf'), true);
  });

  it('returns false for disease or empty labels', () => {
    assert.equal(isHealthyLabel('bercak_daun'), false);
    assert.equal(isHealthyLabel('Bercak Daun'), false);
    assert.equal(isHealthyLabel(null), false);
    assert.equal(isHealthyLabel(undefined), false);
    assert.equal(isHealthyLabel(''), false);
  });
});

describe('sortProbabilities', () => {
  it('sorts probabilities descending with displayLabel and 1-decimal percentage', () => {
    const result = sortProbabilities({
      sehat: 0.0072,
      bercak_daun: 0.9412,
      karat_daun: 0.0201,
      hawar_daun: 0.0315,
    });

    assert.deepEqual(
      result.map((r) => r.label),
      ['bercak_daun', 'hawar_daun', 'karat_daun', 'sehat']
    );
    assert.deepEqual(
      result.map((r) => r.displayLabel),
      ['Bercak Daun', 'Hawar Daun', 'Karat Daun', 'Sehat']
    );
    assert.equal(result[0].percentage, 94.1);
    assert.equal(result[1].percentage, 3.2);
    assert.equal(result[2].percentage, 2.0);
    assert.equal(result[3].percentage, 0.7);
  });

  it('clamps out-of-range values and skips non-finite values', () => {
    const result = sortProbabilities({
      Over: 1.5,
      Under: -0.2,
      Bad: Number.NaN,
      Inf: Number.POSITIVE_INFINITY,
    });

    assert.deepEqual(result, [
      { label: 'Over', displayLabel: 'Over', score: 1, percentage: 100 },
      { label: 'Under', displayLabel: 'Under', score: 0, percentage: 0 },
    ]);
  });

  it('returns empty array for null or undefined', () => {
    assert.deepEqual(sortProbabilities(null), []);
    assert.deepEqual(sortProbabilities(undefined), []);
  });
});

describe('normalizeListField', () => {
  it('handles string, array, nested object, null, and undefined', () => {
    assert.deepEqual(normalizeListField(['Cercospora', '  ', 'Jamur']), [
      'Cercospora',
      'Jamur',
    ]);
    assert.deepEqual(normalizeListField('Jamur Cercospora'), ['Jamur Cercospora']);
    assert.deepEqual(normalizeListField(42), ['42']);
    assert.deepEqual(normalizeListField({ nama: 'Jamur X', efek: 'Bercak' }), [
      'nama: Jamur X',
      'efek: Bercak',
    ]);
    assert.deepEqual(normalizeListField(null), []);
    assert.deepEqual(normalizeListField(undefined), []);
    assert.deepEqual(normalizeListField(''), []);
  });
});

describe('normalizeKnowledgeItems', () => {
  it('extracts structured { name, sumber } objects cleanly', () => {
    const items = normalizeKnowledgeItems([
      {
        name: 'Varietas Tahan',
        sumber: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
      },
      {
        nama: 'Sanitasi Lahan',
        sumber: 'Balai Penelitian',
      },
      'Fungisida kontak',
    ]);

    assert.deepEqual(items, [
      {
        text: 'Varietas Tahan',
        sources: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
      },
      {
        text: 'Sanitasi Lahan',
        sources: ['Balai Penelitian'],
      },
      {
        text: 'Fungisida kontak',
      },
    ]);
  });
});

describe('parseKnowledgeGraph', () => {
  it('parses the OpenAPI example cleanly', () => {
    const parsed = parseKnowledgeGraph({
      penyakit: 'Bercak Daun',
      penyebab: ['Cercospora'],
      penanganan: ['Fungisida'],
    });

    assert.equal(parsed.hasData, true);
    assert.equal(parsed.diseaseName, 'Bercak Daun');
    assert.deepEqual(parsed.causes, [{ text: 'Cercospora' }]);
    assert.deepEqual(parsed.treatments, [{ text: 'Fungisida' }]);
    assert.deepEqual(parsed.symptoms, []);
    assert.deepEqual(parsed.preventions, []);
    assert.deepEqual(parsed.extraSections, []);
  });

  it('parses live Chloros KG with structured penanganan objects', () => {
    const parsed = parseKnowledgeGraph({
      penyakit: 'Sehat',
      penyebab: [],
      penanganan: [
        {
          name: 'Varietas Tahan',
          sumber: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
        },
        {
          name: 'Rotasi Tanaman',
          sumber: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
        },
      ],
    });

    assert.equal(parsed.hasData, true);
    assert.equal(parsed.diseaseName, 'Sehat');
    assert.deepEqual(parsed.causes, []);
    assert.deepEqual(parsed.treatments, [
      {
        text: 'Varietas Tahan',
        sources: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
      },
      {
        text: 'Rotasi Tanaman',
        sources: ['Kurasi manual: tindakan pencegahan agar tanaman tetap sehat'],
      },
    ]);
  });

  it('supports string values and optional known fields', () => {
    const parsed = parseKnowledgeGraph({
      tanaman: 'Padi',
      deskripsi: 'Infeksi jamur pada daun.',
      gejala: 'Bercak abu-abu tepi cokelat',
      penyebab: 'Pyricularia oryzae',
      penanganan: ['Fungisida tricyclazole'],
      pencegahan: ['Drainase baik'],
    });

    assert.equal(parsed.hasData, true);
    assert.equal(parsed.plantName, 'Padi');
    assert.equal(parsed.description, 'Infeksi jamur pada daun.');
    assert.deepEqual(parsed.symptoms, [{ text: 'Bercak abu-abu tepi cokelat' }]);
    assert.deepEqual(parsed.causes, [{ text: 'Pyricularia oryzae' }]);
    assert.deepEqual(parsed.treatments, [{ text: 'Fungisida tricyclazole' }]);
    assert.deepEqual(parsed.preventions, [{ text: 'Drainase baik' }]);
  });

  it('collects unknown additionalProperties into humanized extraSections', () => {
    const parsed = parseKnowledgeGraph({
      penyakit: 'Bercak Daun',
      tingkat_keparahan: 'Tinggi',
      referensi_jurnal: ['Jurnal A', 'Jurnal B'],
      kosong: [],
    });

    assert.equal(parsed.hasData, true);
    assert.deepEqual(parsed.extraSections, [
      {
        key: 'tingkat_keparahan',
        title: 'Tingkat Keparahan',
        items: [{ text: 'Tinggi' }],
      },
      {
        key: 'referensi_jurnal',
        title: 'Referensi Jurnal',
        items: [{ text: 'Jurnal A' }, { text: 'Jurnal B' }],
      },
    ]);
  });

  it('returns empty structure for null or undefined', () => {
    const parsedNull = parseKnowledgeGraph(null);
    assert.equal(parsedNull.hasData, false);
    assert.deepEqual(parsedNull.causes, []);
    assert.deepEqual(parsedNull.treatments, []);

    const parsedUndef = parseKnowledgeGraph(undefined);
    assert.equal(parsedUndef.hasData, false);
  });
});

describe('getHistorySummaryText', () => {
  it('returns message for low_confidence item', () => {
    const summary = getHistorySummaryText({
      status: 'low_confidence',
      predicted_label: null,
      candidate_label: 'bercak_daun',
      message: 'Citra kurang jelas. Silakan foto ulang.',
      knowledge_graph: null,
    });
    assert.equal(summary, 'Citra kurang jelas. Silakan foto ulang.');
  });

  it('returns healthy message for healthy leaf without description', () => {
    const summary = getHistorySummaryText({
      status: 'success',
      predicted_label: 'sehat',
      candidate_label: null,
      message: null,
      knowledge_graph: {
        penyakit: 'Sehat',
        penyebab: [],
        penanganan: [{ name: 'Varietas Tahan' }],
      },
    });
    assert.equal(summary, 'Daun terdeteksi dalam kondisi sehat.');
  });

  it('prefers cause preview, then treatment, then fallback', () => {
    assert.equal(
      getHistorySummaryText({
        status: 'success',
        predicted_label: 'bercak_daun',
        knowledge_graph: {
          penyebab: [{ name: 'Cercospora' }],
          penanganan: [{ name: 'Fungisida' }],
        },
      }),
      'Penyebab: Cercospora'
    );

    assert.equal(
      getHistorySummaryText({
        status: 'success',
        predicted_label: 'bercak_daun',
        knowledge_graph: { penanganan: [{ name: 'Fungisida' }] },
      }),
      'Penanganan: Fungisida'
    );

    assert.equal(
      getHistorySummaryText({
        status: 'success',
        predicted_label: 'bercak_daun',
        knowledge_graph: null,
      }),
      'Detail Knowledge Graph belum tersedia.'
    );
  });
});
