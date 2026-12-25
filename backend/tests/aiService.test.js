import test from 'node:test';
import assert from 'node:assert/strict';
import { careerChat, cosineSimilarity, parseJsonResponse } from '../src/services/aiService.js';

test('parseJsonResponse parses plain JSON', () => {
  assert.deepEqual(parseJsonResponse('{"score": 82}'), { score: 82 });
});

test('parseJsonResponse removes markdown fences and surrounding text', () => {
  const text = 'Here is the result:\n```json\n[{"question":"Explain closures"}]\n```';
  assert.deepEqual(parseJsonResponse(text), [{ question: 'Explain closures' }]);
});

test('parseJsonResponse rejects invalid JSON', () => {
  assert.throws(() => parseJsonResponse('not json'), /invalid JSON/i);
});

test('cosineSimilarity calculates normalized similarity', () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], [1]), 0);
});

test('AI service returns a clear 503 when Gemini is not configured', async () => {
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    await assert.rejects(() => careerChat({ message: 'Hello' }), (error) => error.status === 503);
  } finally {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});
