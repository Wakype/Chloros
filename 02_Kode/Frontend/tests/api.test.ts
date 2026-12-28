import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  analyzeLeafImage,
  checkApiHealth,
  ChlorosApiError,
  normalizePredictionResponse,
  PredictionLowConfidenceResponse,
  PredictionSuccessResponse,
  setUploadFileResolver,
} from '../src/services/api';

describe('analyzeLeafImage', () => {
  it('sends POST /api/predict with FormData leaf_img and no forced Content-Type', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;

    const successPayload: PredictionSuccessResponse = {
      status: 'success',
      predicted_label: 'Bercak Daun',
      confidence: 0.9412,
      probabilities: {
        'Bercak Daun': 0.9412,
        'Hawar Daun': 0.0315,
        'Karat Daun': 0.0201,
        Sehat: 0.0072,
      },
      knowledge_graph: {
        penyakit: 'Bercak Daun',
        penyebab: ['Cercospora'],
        penanganan: ['Fungisida'],
      },
    };

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify(successPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const result = await analyzeLeafImage('file:///tmp/leaf.jpg', {
      baseUrl: 'https://chloros.example.test',
      fetchImpl: mockFetch,
    });

    assert.equal(capturedUrl, 'https://chloros.example.test/api/predict');
    if (!capturedInit) throw new Error('Expected fetch init to be captured');
    assert.equal(capturedInit.method, 'POST');
    assert.ok(capturedInit.body instanceof FormData);
    assert.equal((capturedInit.body as FormData).has('leaf_img'), true);

    const headers = new Headers(capturedInit.headers);
    assert.equal(headers.has('content-type'), false);
    assert.deepEqual(result, successPayload);
  });

  it('normalizes live Chloros response where status is numeric 200 with structured KG', async () => {
    const livePayload = {
      status: 200,
      predicted_label: 'sehat',
      confidence: 0.9305,
      probabilities: {
        bercak_daun: 0.0031,
        hawar_daun: 0.0008,
        karat_daun: 0.0656,
        sehat: 0.9305,
      },
      knowledge_graph: {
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
      },
    };

    const result = await analyzeLeafImage('file:///tmp/sehat.jpg', {
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () =>
        new Response(JSON.stringify(livePayload), { status: 200 }),
    });

    assert.equal(result.status, 'success');
    assert.equal(result.predicted_label, 'sehat');
    assert.equal(result.confidence, 0.9305);
    assert.deepEqual(result.probabilities, livePayload.probabilities);
    assert.deepEqual(result.knowledge_graph, livePayload.knowledge_graph);
  });

  it('returns success payload even when knowledge_graph is null', async () => {
    const payload: PredictionSuccessResponse = {
      status: 'success',
      predicted_label: 'Sehat',
      confidence: 0.98,
      probabilities: { Sehat: 0.98, 'Bercak Daun': 0.02 },
      knowledge_graph: null,
    };

    const result = await analyzeLeafImage('file:///tmp/healthy.jpg', {
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () =>
        new Response(JSON.stringify(payload), { status: 200 }),
    });

    assert.equal(result.status, 'success');
    assert.equal(result.knowledge_graph, null);
  });

  it('uses registered UploadFileResolver for Expo SDK 58 FormData bytes part', async () => {
    let resolverCalled = false;
    let capturedPart: unknown = null;

    setUploadFileResolver(async (imageUri, meta) => {
      resolverCalled = true;
      assert.equal(imageUri, 'file:///cache/scan.jpg');
      assert.equal(meta.mimeType, 'image/jpeg');
      return {
        name: meta.filename,
        type: meta.mimeType,
        bytes: async () => new Uint8Array([0xff, 0xd8, 0xff]),
      };
    });

    try {
      const payload: PredictionSuccessResponse = {
        status: 'success',
        predicted_label: 'sehat',
        confidence: 0.95,
        probabilities: { sehat: 0.95 },
        knowledge_graph: null,
      };

      const result = await analyzeLeafImage('file:///cache/scan.jpg', {
        baseUrl: 'https://chloros.example.test',
        fetchImpl: async (_input, init) => {
          const body = init?.body as FormData;
          capturedPart = body.get('leaf_img');
          return new Response(JSON.stringify(payload), { status: 200 });
        },
      });

      assert.equal(resolverCalled, true);
      assert.ok(capturedPart);
      assert.equal(result.status, 'success');
    } finally {
      setUploadFileResolver(null);
    }
  });

  it('surfaces diagnostic message for non-network local upload errors', async () => {
    await assert.rejects(
      () =>
        analyzeLeafImage('file:///tmp/leaf.jpg', {
          baseUrl: 'https://chloros.example.test',
          fetchImpl: async () => {
            throw new Error('Unsupported FormDataPart implementation');
          },
        }),
      (err: unknown) => {
        if (!(err instanceof ChlorosApiError)) return false;
        assert.equal(err.httpStatus, 0);
        assert.match(err.detail, /Unsupported FormDataPart implementation/);
        return true;
      }
    );
  });

  it('returns low_confidence payload as specified by OpenAPI', async () => {
    const lowPayload: PredictionLowConfidenceResponse = {
      status: 'low_confidence',
      predicted_label: null,
      candidate_label: 'Bercak Daun',
      confidence: 0.4218,
      message: 'Citra kurang jelas atau tidak dikenali. Silakan foto ulang.',
      probabilities: {
        'Bercak Daun': 0.4218,
        'Hawar Daun': 0.3105,
        'Karat Daun': 0.162,
        Sehat: 0.1057,
      },
      knowledge_graph: null,
    };

    const result = await analyzeLeafImage('file:///tmp/blur.jpg', {
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () =>
        new Response(JSON.stringify(lowPayload), { status: 200 }),
    });

    assert.deepEqual(result, lowPayload);
  });

  for (const [status, detail] of [
    [400, 'leaf_img wajib diisi!'],
    [413, 'Ukuran file melebihi batas 10 MB.'],
    [429, 'Terlalu banyak permintaan scan. Coba lagi sebentar lagi.'],
  ] as const) {
    it(`throws ChlorosApiError with detail on HTTP ${status}`, async () => {
      await assert.rejects(
        () =>
          analyzeLeafImage('file:///tmp/leaf.jpg', {
            baseUrl: 'https://chloros.example.test',
            fetchImpl: async () =>
              new Response(JSON.stringify({ detail }), {
                status,
                headers: { 'Content-Type': 'application/json' },
              }),
          }),
        (err: unknown) => {
          if (!(err instanceof ChlorosApiError)) return false;
          assert.equal(err.httpStatus, status);
          assert.equal(err.detail, detail);
          return true;
        }
      );
    });
  }

  for (const [status, expected] of [
    [500, /kesalahan pada server/i],
    [502, /gagal terhubung ke layanan/i],
    [503, /server sedang tidak aktif/i],
    [504, /batas waktu/i],
    [521, /server sedang tidak aktif/i],
    [530, /server sedang tidak aktif/i],
  ] as const) {
    it(`never shows the raw server text on HTTP ${status}`, async () => {
      await assert.rejects(
        () =>
          analyzeLeafImage('file:///tmp/leaf.jpg', {
            baseUrl: 'https://chloros.example.test',
            fetchImpl: async () =>
              new Response(
                JSON.stringify({
                  detail:
                    'The host is configured as a Cloudflare Tunnel, but Cloudflare is currently unable to reach it.',
                }),
                { status, headers: { 'Content-Type': 'application/json' } }
              ),
          }),
        (err: unknown) => {
          if (!(err instanceof ChlorosApiError)) return false;
          assert.equal(err.httpStatus, status);
          assert.match(err.detail, expected);
          assert.doesNotMatch(err.detail, /cloudflare/i);
          return true;
        }
      );
    });
  }

  it('provides Indonesian fallback message when error response is non-JSON', async () => {
    await assert.rejects(
      () =>
        analyzeLeafImage('file:///tmp/leaf.jpg', {
          baseUrl: 'https://chloros.example.test',
          fetchImpl: async () => new Response('Bad Gateway', { status: 502 }),
        }),
      (err: unknown) => {
        if (!(err instanceof ChlorosApiError)) return false;
        assert.equal(err.httpStatus, 502);
        assert.ok(err.detail.length > 0);
        return true;
      }
    );
  });

  it('throws ChlorosApiError with httpStatus 0 on network failure', async () => {
    await assert.rejects(
      () =>
        analyzeLeafImage('file:///tmp/leaf.jpg', {
          baseUrl: 'https://chloros.example.test',
          fetchImpl: async () => {
            throw new TypeError('Network request failed');
          },
        }),
      (err: unknown) => {
        if (!(err instanceof ChlorosApiError)) return false;
        assert.equal(err.httpStatus, 0);
        assert.match(err.detail, /terhubung|jaringan/i);
        return true;
      }
    );
  });

  it('throws ChlorosApiError with httpStatus 504 on timeout', async () => {
    await assert.rejects(
      () =>
        analyzeLeafImage('file:///tmp/leaf.jpg', {
          baseUrl: 'https://chloros.example.test',
          timeoutMs: 20,
          fetchImpl: (_input, init) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                const abortErr = new Error('Aborted');
                abortErr.name = 'AbortError';
                reject(abortErr);
              });
            }),
        }),
      (err: unknown) => {
        if (!(err instanceof ChlorosApiError)) return false;
        assert.equal(err.httpStatus, 504);
        assert.match(err.detail, /batas waktu|timeout/i);
        return true;
      }
    );
  });
});

describe('normalizePredictionResponse', () => {
  it('returns null for malformed payloads', () => {
    assert.equal(normalizePredictionResponse(null), null);
    assert.equal(normalizePredictionResponse({ status: 'success' }), null);
    assert.equal(normalizePredictionResponse({ status: 500, confidence: 0.5, probabilities: {} }), null);
  });

  it('accepts low_confidence inferred from predicted_label null + candidate_label', () => {
    const normalized = normalizePredictionResponse({
      status: 200,
      predicted_label: null,
      candidate_label: 'bercak_daun',
      confidence: 0.35,
      probabilities: { bercak_daun: 0.35, sehat: 0.2 },
    });
    assert.ok(normalized);
    if (normalized.status !== 'low_confidence') {
      assert.fail(`Expected low_confidence, got ${normalized.status}`);
    }
    assert.equal(normalized.candidate_label, 'bercak_daun');
  });

  it('keeps the blurry reason and ignores unknown reasons', () => {
    const base = {
      status: 'low_confidence',
      predicted_label: null,
      candidate_label: 'sehat',
      confidence: 0.95,
      message: 'Foto terlalu buram.',
      probabilities: { sehat: 0.95 },
      knowledge_graph: null,
    };
    const blurry = normalizePredictionResponse({ ...base, reason: 'blurry' });
    assert.ok(blurry?.status === 'low_confidence');
    assert.equal(blurry.reason, 'blurry');

    const other = normalizePredictionResponse({ ...base, reason: 'apa saja' });
    assert.ok(other?.status === 'low_confidence');
    assert.equal(other.reason, undefined);
  });

  it('unwraps the live `{ status: 200, data: {...} }` success envelope', () => {
    const normalized = normalizePredictionResponse({
      status: 200,
      data: {
        status: 'success',
        predicted_label: 'bercak_daun',
        confidence: 0.6556,
        probabilities: { bercak_daun: 0.6556, hawar_daun: 0.1756, sehat: 0.1479 },
        knowledge_graph: {
          penyakit: 'Bercak Daun',
          penyebab: [{ name: 'Cercospora', sumber: ['Jurnal-Bercak-daun.pdf'] }],
        },
      },
    });
    assert.ok(normalized);
    if (normalized.status !== 'success') {
      assert.fail(`Expected success, got ${normalized.status}`);
    }
    assert.equal(normalized.predicted_label, 'bercak_daun');
    assert.equal(normalized.confidence, 0.6556);
    assert.equal(normalized.knowledge_graph?.penyakit, 'Bercak Daun');
  });

  it('unwraps a wrapped low_confidence envelope too', () => {
    const normalized = normalizePredictionResponse({
      status: 200,
      data: {
        status: 'low_confidence',
        predicted_label: null,
        candidate_label: 'sehat',
        confidence: 0.513,
        message: 'Citra kurang jelas atau tidak dikenali. Silakan foto ulang.',
        probabilities: { sehat: 0.513, hawar_daun: 0.2792 },
        knowledge_graph: null,
      },
    });
    assert.ok(normalized);
    assert.equal(normalized.status, 'low_confidence');
  });
});

describe('checkApiHealth', () => {
  it('returns ok: true when /api/health returns status ok', async () => {
    const result = await checkApiHealth({
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () =>
        new Response(JSON.stringify({ status: 'ok' }), { status: 200 }),
    });
    assert.equal(result.ok, true);
  });

  it('returns ok: false on HTTP 500 or network error', async () => {
    const httpFail = await checkApiHealth({
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () => new Response('error', { status: 500 }),
    });
    assert.equal(httpFail.ok, false);

    const netFail = await checkApiHealth({
      baseUrl: 'https://chloros.example.test',
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });
    assert.equal(netFail.ok, false);
  });
});
