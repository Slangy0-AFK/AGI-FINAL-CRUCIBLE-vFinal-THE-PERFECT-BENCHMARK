(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CrucibleReviews = api;
})(globalThis, function () {
  "use strict";

  const RUBRIC = [
    { id: "originality", label: "Originality" },
    { id: "clarity", label: "Clarity" },
    { id: "usefulness", label: "Usefulness" },
    { id: "surprise", label: "Surprise" }
  ];
  const PACKET_SCHEMA = "agi-crucible-blind-story-v1";
  const RESULTS_SCHEMA = "agi-crucible-review-results-v1";

  function isReviewId(value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(value);
  }

  function storyFingerprint(story) {
    let hash = 14695981039346656037n;
    for (let index = 0; index < story.length; index++) {
      hash ^= BigInt(story.charCodeAt(index));
      hash = BigInt.asUintN(64, hash * 1099511628211n);
    }
    return hash.toString(16).padStart(16, "0");
  }

  function storyReviewId(runId, story) {
    if (!isReviewId(runId) || typeof story !== "string" || !story.trim()) throw new Error("A valid run ID and non-empty story are required.");
    return `${runId}-${storyFingerprint(story)}`;
  }

  function validatePacket(packet) {
    const problems = [];
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      return { ok: false, problems: ["Packet must be a JSON object."] };
    }
    if (packet.schema !== PACKET_SCHEMA) problems.push("Unrecognized blind story packet schema.");
    if (!isReviewId(packet.review_id)) problems.push("Packet must include a valid review ID.");
    if (typeof packet.story !== "string" || !packet.story.trim()) problems.push("Packet must include a non-empty story.");
    if (typeof packet.story === "string" && packet.story.trim() && isReviewId(packet.review_id) &&
      !packet.review_id.endsWith(`-${storyFingerprint(packet.story)}`)) {
      problems.push("Packet ID does not match the included story.");
    }
    return { ok: problems.length === 0, problems };
  }

  function validateReview(review) {
    const problems = [];
    if (!review || typeof review !== "object" || Array.isArray(review)) {
      return { ok: false, problems: ["Review must be a JSON object."] };
    }
    if (typeof review.submission_id !== "string" || !review.submission_id.trim()) problems.push("Review must include a submission ID.");
    if (typeof review.reviewer_code !== "string" || review.reviewer_code.length > 80) problems.push("Reviewer code must be text of at most 80 characters.");
    if (typeof review.submitted_at !== "string" || !review.submitted_at.trim()) problems.push("Review must include a submission time.");
    if (!review.ratings || typeof review.ratings !== "object" || Array.isArray(review.ratings)) {
      problems.push("Review must include all four rubric ratings.");
    } else {
      for (const { id, label } of RUBRIC) {
        if (!Number.isInteger(review.ratings[id]) || review.ratings[id] < 1 || review.ratings[id] > 5) {
          problems.push(`${label} must be a whole-number rating from 1 to 5.`);
        }
      }
    }
    if (typeof review.comments !== "string" || review.comments.length > 2000) problems.push("Comments must be text of at most 2,000 characters.");
    return { ok: problems.length === 0, problems };
  }

  function sameReview(left, right) {
    return left.submission_id === right.submission_id &&
      left.reviewer_code === right.reviewer_code &&
      left.submitted_at === right.submitted_at &&
      left.comments === right.comments &&
      RUBRIC.every(({ id }) => left.ratings[id] === right.ratings[id]);
  }

  function mergeResults(reviewId, currentReviews, bundle) {
    if (!isReviewId(reviewId)) return { ok: false, problems: ["A valid review ID is required."] };
    if (!Array.isArray(currentReviews)) return { ok: false, problems: ["Current reviews must be an array."] };
    if (currentReviews.some(review => !validateReview(review).ok)) {
      return { ok: false, problems: ["Current reviews contain an invalid entry."] };
    }
    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle) || bundle.schema !== RESULTS_SCHEMA) {
      return { ok: false, problems: ["Unrecognized review results file."] };
    }
    if (bundle.review_id !== reviewId) return { ok: false, problems: ["Review results belong to a different story packet."] };
    if (!Array.isArray(bundle.reviews)) return { ok: false, problems: ["Review results must contain a reviews array."] };
    for (const review of bundle.reviews) {
      const validation = validateReview(review);
      if (!validation.ok) return { ok: false, problems: validation.problems };
    }

    const merged = [...currentReviews];
    let imported = 0;
    for (const review of bundle.reviews) {
      const existing = merged.find(item => item.submission_id === review.submission_id);
      if (existing) {
        if (!sameReview(existing, review)) {
          return { ok: false, problems: [`Conflicting review submission ID: ${review.submission_id}.`] };
        }
        continue;
      }
      merged.push(review);
      imported++;
    }
    return { ok: true, reviews: merged, imported };
  }

  function summarize(reviews) {
    const averages = {};
    for (const { id } of RUBRIC) {
      const values = reviews.map(review => review.ratings[id]).filter(Number.isInteger);
      averages[id] = values.length
        ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2))
        : null;
    }
    return { count: reviews.length, averages };
  }

  return { RUBRIC, PACKET_SCHEMA, RESULTS_SCHEMA, isReviewId, storyFingerprint, storyReviewId, validatePacket, validateReview, mergeResults, summarize };
});
