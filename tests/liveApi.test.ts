import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  checkApiHealth,
  DEFAULT_CHLOROS_API_URL,
  normalizePredictionResponse,
} from '../src/services/api';
import { parseKnowledgeGraph } from '../src/utils/knowledgeGraph';

describe('Chloros live API contract', () => {
  it('GET /api/health returns 200 ok', async () => {
    const health = await checkApiHealth({
      baseUrl: DEFAULT_CHLOROS_API_URL,
      timeoutMs: 12000,
    });
    assert.equal(health.ok, true);
    assert.equal(health.statusText, 'ok');
  });

  it('POST /api/predict without leaf_img returns HTTP 400 with detail', async () => {
    const formData = new FormData();
    const res = await fetch(`${DEFAULT_CHLOROS_API_URL}/api/predict`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    });

    assert.equal(res.status, 400);
    const body = (await res.json()) as { detail?: string };
    assert.equal(typeof body.detail, 'string');
    assert.ok((body.detail ?? '').length > 0);
  });

  it('POST /api/predict with image normalizes cleanly into PredictionApiResponse and ParsedKnowledgeGraph', async () => {
    const samplePath = path.resolve(process.cwd(), 'assets/images/icon.png');
    const bytes = fs.readFileSync(samplePath);
    const blob = new Blob([bytes], { type: 'image/png' });

    const formData = new FormData();
    formData.append('leaf_img', blob, 'icon.png');

    const res = await fetch(`${DEFAULT_CHLOROS_API_URL}/api/predict`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    });

    const rawText = await res.text();
    console.log('LIVE_PREDICT_STATUS:', res.status);
    console.log('LIVE_PREDICT_BODY:', rawText);

    assert.equal(res.status, 200);
    const rawJson = JSON.parse(rawText) as unknown;
    const normalized = normalizePredictionResponse(rawJson);
    if (!normalized) {
      assert.fail(`Failed to normalize live response: ${rawText}`);
    }

    assert.ok(normalized.confidence >= 0 && normalized.confidence <= 1);
    assert.ok(Object.keys(normalized.probabilities).length > 0);

    if (normalized.status === 'success') {
      assert.equal(typeof normalized.predicted_label, 'string');
      const kg = parseKnowledgeGraph(normalized.knowledge_graph);
      assert.equal(typeof kg.hasData, 'boolean');
    } else {
      assert.equal(normalized.predicted_label, null);
      assert.equal(typeof normalized.candidate_label, 'string');
      assert.equal(typeof normalized.message, 'string');
    }
  });
});
