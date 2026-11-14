const test = require('node:test');
const assert = require('node:assert/strict');

const {
  PACKET_SCHEMA,
  RESULTS_SCHEMA,
  storyReviewId,
  validatePacket,
  validateReview,
  mergeResults,
  summarize
} = require('../reviews.js');

const packetStory = 'The Reconciliation.';
const packetId = storyReviewId('run-1', packetStory);
const packet = { schema: PACKET_SCHEMA, review_id: packetId, story: packetStory };

function review(id, ratings = {}) {
  return {
    submission_id: id,
    reviewer_code: 'reader-1',
    submitted_at: '2026-01-01T00:00:00.000Z',
    ratings: { originality: 4, clarity: 3, usefulness: 5, surprise: 2, ...ratings },
    comments: ''
  };
}

test('blind packets require a known schema, ID, and story', () => {
  assert.equal(validatePacket(packet).ok, true);
  assert.equal(validatePacket({ ...packet, story: ' ' }).ok, false);
  assert.equal(validatePacket({ ...packet, schema: 'unknown' }).ok, false);
  assert.equal(validatePacket({ ...packet, story: 'changed story' }).ok, false);
});

test('story-bound packet IDs are stable and change with the story', () => {
  assert.equal(storyReviewId('run-1', packetStory), packetId);
  assert.notEqual(storyReviewId('run-1', 'A different story'), packetId);
});

test('reviews require four integer ratings from one through five', () => {
  assert.equal(validateReview(review('submission-1')).ok, true);
  assert.equal(validateReview(review('submission-2', { clarity: 5.5 })).ok, false);
  assert.equal(validateReview(review('submission-3', { surprise: 6 })).ok, false);
});

test('review averages are calculated per rubric dimension', () => {
  assert.deepEqual(summarize([review('one'), review('two', { originality: 2, clarity: 5 })]), {
    count: 2,
    averages: { originality: 3, clarity: 4, usefulness: 5, surprise: 2 }
  });
  assert.deepEqual(summarize([]), {
    count: 0,
    averages: { originality: null, clarity: null, usefulness: null, surprise: null }
  });
});

test('review results import merges unique submissions and ignores exact duplicates', () => {
  const first = review('submission-1');
  const second = review('submission-2');
  const bundle = { schema: RESULTS_SCHEMA, review_id: packetId, reviews: [first, second] };

  assert.deepEqual(mergeResults(packetId, [first], bundle), {
    ok: true,
    reviews: [first, second],
    imported: 1
  });

  const reorderedDuplicate = {
    comments: first.comments,
    ratings: first.ratings,
    submitted_at: first.submitted_at,
    reviewer_code: first.reviewer_code,
    submission_id: first.submission_id
  };
  assert.equal(mergeResults(packetId, [first], {
    schema: RESULTS_SCHEMA,
    review_id: packetId,
    reviews: [reorderedDuplicate]
  }).imported, 0);
});

test('review results reject a different story and conflicting submission IDs', () => {
  const first = review('submission-1');
  assert.equal(mergeResults(`${packetId}-wrong`, [], {
    schema: RESULTS_SCHEMA,
    review_id: packetId,
    reviews: [first]
  }).ok, false);

  const conflicting = review('submission-1', { originality: 1 });
  const result = mergeResults(packetId, [first], {
    schema: RESULTS_SCHEMA,
    review_id: packetId,
    reviews: [conflicting]
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join(' '), /Conflicting review submission ID/);
});

test('review result imports reject malformed review entries', () => {
  const result = mergeResults(packetId, [], {
    schema: RESULTS_SCHEMA,
    review_id: packetId,
    reviews: [review('submission-1', { surprise: 0 })]
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join(' '), /Surprise/);
});
