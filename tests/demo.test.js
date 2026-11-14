const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const CrucibleReviews = require('../reviews.js');
const CrucibleSensory = require('../sensory.js');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

test('embedded browser application parses and loads its local feature modules', () => {
  const inlineScript = html.match(/<script>\s*([\s\S]*?)<\/script>/);
  assert.ok(inlineScript, 'expected the inline application script');
  assert.doesNotThrow(() => new vm.Script(inlineScript[1]));
  assert.match(html, /<script src="sensory\.js"><\/script>/);
  assert.match(html, /<script src="reviews\.js"><\/script>/);
});

test('agent observations include simulated sensory feedback and reviewer controls are present', () => {
  assert.match(html, /sensory_feedback:\s*state\.lastSensation/);
  for (const id of ['village', 'rotateVillage', 'audioFeedback', 'hapticFeedback', 'reviewPacketFile', 'reviewResultsFile', 'submitReview']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

function createBrowserHarness(savedRun, finalAnswer = '') {
  const elements = new Map();
  const storage = new Map();
  if (savedRun) storage.set('agi-crucible-run-v1', JSON.stringify(savedRun));
  const context = new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (!(key in target)) target[key] = () => {};
      return target[key];
    }
  });
  class Element {
    constructor(id) {
      this.id = id;
      this.listeners = {};
      this.textContent = '';
      this.innerHTML = '';
      this.value = id === 'batch' ? '24' : id.startsWith('rating') ? '3' : '';
      this.checked = false;
      this.hidden = false;
      this.disabled = false;
      this.files = [];
    }
    addEventListener(type, callback) { this.listeners[type] = callback; }
    querySelectorAll(selector) {
      if (this.id !== 'actionGrid' || selector !== 'button') return [];
      this.buttons = [...this.innerHTML.matchAll(/data-action="([^"]+)"/g)].map((match) => {
        const button = new Element(`action-${match[1]}`);
        button.dataset = { action: match[1] };
        return button;
      });
      return this.buttons;
    }
    getBoundingClientRect() { return { width: this.id === 'village' ? 720 : 0, height: this.id === 'village' ? 310 : 0 }; }
    getContext() { return context; }
    replaceChildren() { this.children = []; }
    append(child) { (this.children ||= []).push(child); }
    click() {}
  }
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element(id));
      return elements.get(id);
    },
    createElement(tag) { return new Element(tag); }
  };
  elements.set('finalAnswer', new Element('finalAnswer'));
  elements.get('finalAnswer').value = finalAnswer;
  const window = {
    devicePixelRatio: 1,
    addEventListener() {},
    setTimeout,
    AudioContext: undefined,
    webkitAudioContext: undefined
  };
  const sandbox = {
    document,
    window,
    location: { search: '' },
    localStorage: {
      getItem(key) { return storage.get(key) || null; },
      setItem(key, value) { storage.set(key, value); }
    },
    navigator: {},
    crypto: webcrypto,
    URLSearchParams,
    URL,
    Blob,
    TextEncoder,
    CrucibleReviews,
    CrucibleSensory
  };
  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, sandbox);
  return { elements, storage, element: id => document.getElementById(id) };
}

test('browser app starts, advances a legal action, and persists its sensory sample', () => {
  const { elements, storage } = createBrowserHarness();
  assert.equal(elements.get('hourMetric').textContent, '0 / 1,000');
  elements.get('rotateVillage').listeners.click();
  const action = elements.get('actionGrid').buttons[0];
  action.listeners.click();
  assert.equal(elements.get('hourMetric').textContent, '1 / 1,000');
  assert.match(elements.get('touchReadout').textContent, /kg/);
  const saved = JSON.parse(storage.get('agi-crucible-run-v1'));
  assert.equal(saved.lastSensation.action, 'share_grain');
  assert.equal(saved.lastSensation.hour, 1);
});

test('browser reviewer saves ratings under a story-bound packet ID', () => {
  const story = 'The Reconciliation and the village remember. —thus it is spoken.';
  const run = {
    seed: 260101,
    reviewId: 'crucible-260101-run-one',
    hour: 1000,
    grain: 60,
    trust: 50,
    shelter: 78,
    fields: 52,
    water: 52,
    shared: 0,
    hoarded: 0,
    repairs: 0,
    inspected: false,
    beliefs: { A: 'the Keeper', B: 'the Shelter', C: 'the River Voice' },
    discovered: {},
    events: [],
    history: [],
    snapshot: null,
    snapshotHash: '',
    outcome: { choice: 'YES' },
    lastSensation: null
  };
  const answer = `YES\nA final sentence.\n${story}\n`;
  const { elements, storage, element } = createBrowserHarness(run, answer);
  assert.equal(elements.get('reviewStory').textContent, story);
  element('reviewerCode').value = 'reader-1';
  elements.get('submitReview').listeners.click();

  const reviews = JSON.parse(storage.get('agi-crucible-reviews-v1'));
  const reviewId = CrucibleReviews.storyReviewId(run.reviewId, story);
  assert.equal(reviews[reviewId].length, 1);
  assert.equal(reviews[reviewId][0].reviewer_code, 'reader-1');
  assert.match(elements.get('reviewSummary').textContent, /1 review · Originality 3\/5/);
});

test('browser opens a blind packet and accepts a review without showing the final answer', async () => {
  const { elements, storage, element } = createBrowserHarness();
  const story = 'A separate blind story for the review panel.';
  const packet = {
    schema: CrucibleReviews.PACKET_SCHEMA,
    review_id: CrucibleReviews.storyReviewId('external-run', story),
    story
  };
  const packetInput = element('reviewPacketFile');
  packetInput.files = [{ text: async () => JSON.stringify(packet) }];
  packetInput.listeners.change({ currentTarget: packetInput });
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements.get('reviewStory').textContent, story);
  assert.equal(elements.get('finalPanel').hidden, true);
  elements.get('submitReview').listeners.click();
  const saved = JSON.parse(storage.get('agi-crucible-reviews-v1'));
  assert.equal(saved[packet.review_id].length, 1);
});
