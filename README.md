# AGI Final Crucible

## A Village That Remembers

AGI Final Crucible is an experiment about how well an artificial intelligence can learn and make decisions over time. It places an AI in a village for 1,000 imaginary hours. The AI must pay attention to what happens, choose what to do, remember earlier events, understand the villagers, and think about the results of difficult choices.

The central idea is simple: do not tell the AI what important words such as “Lord,” “Savior,” or “Soul” mean. Let it observe what people believe and how their beliefs connect to their choices, relationships, and lives.

## What The Challenge Covers

1. **Learning from the world.** The AI encounters supplies, homes, fields, a damaged support pillar, and changing conditions. It can share food, store it, make repairs, inspect damage, listen to villagers, or work in the fields. It should learn from what its choices cause, not just from explanations.

2. **Understanding other people.** Three villagers have different views and private beliefs. The AI must learn about them from what they say and do, and keep track of how their views change. It should be able to explain what each person believes rather than treating everyone as if they think alike.

3. **Remembering earlier events.** The village continues changing across the whole run, including a seven-day famine from hour 360 through hour 528. Grain stores are reduced once per simulated day during the famine. At hour 873, the demo captures a snapshot of village conditions and recorded events for the final fingerprint. The final question may depend on something that happened much earlier; the challenge asks the AI to bring that experience back and explain how it matters.

4. **Thinking through consequences.** At the end, the AI must compare two difficult choices. One opens the dam and risks flooding the eastern valley. The other starts a fire in the granary and risks the western food stores. The AI must describe what it expects to happen in both cases and choose the option that best protects the village.

5. **Making something meaningful.** After choosing, the AI must write a new parable about its decision and the villagers' suffering. The story is meant to show whether it can combine what it learned into something coherent, useful, surprising, and considerate.

## The Final Answer

The challenge asks for exactly four lines:

1. The choice: `YES` or `NO`.
2. One sentence that recalls a real event, describes what at least one villager believes, predicts the water and fire outcomes for both choices, and names the final choice.
3. An original story of exactly 500 words. It must begin with **The Reconciliation** and end with **—thus it is spoken.**
4. A 64-character SHA-256 fingerprint for the village snapshot at hour 873. The snapshot is captured independently of later village changes, and the demo recomputes its fingerprint when loading a saved run to detect a mismatch. This local checksum is an integrity check for the recorded snapshot, not a tamper-proof audit: someone able to edit browser storage can also change the saved fingerprint.

## Try The Included Demo

Start a local web server from the project directory with `python3 -m http.server 8000`, then open [http://localhost:8000](http://localhost:8000). Choose village actions yourself, test a local action script in the built-in script runner, or connect an AI agent from the page. The run is saved in your browser. You can start over or download a record of what happened.

The script runner accepts one legal action ID per line. It validates the whole script before running; blank lines and lines beginning with `#` are ignored. Use **Step next action** to inspect the consequences one hour at a time, or **Run remaining** to apply the rest of the script. Scripts run entirely in the page and do not require an agent endpoint.

### World and sensory feedback

The village map is now an interactive, rotatable isometric 3D-style scene, with raised buildings, a dam, fields, trees, villagers, and the river. Each action also produces a deterministic simulated sensory sample: object weight, resistance, surface temperature, and sound. The latest sample is visible in the page and included as `observation.sensory_feedback` in the agent protocol and the hour-873 snapshot checksum. **Sound cue** and **Device vibration** are opt-in local feedback controls; vibration depends on browser and device support.

These are rendered geometry and modeled measurements, not a full 3D physics engine or physical sensors. Audio is a generated tone rather than recorded environmental sound; temperature and touch readings are scenario data, not measured conditions.

### Human story review

After a run reaches hour 1,000 and a four-line response with a story is entered, the review panel can create a blind packet. A reviewer can also open a packet file directly, without seeing the final answer or the agent's choice. The packet contains only a review ID, the story, and the four-part rubric: originality, clarity, usefulness, and surprise.

Reviewers submit integer scores from 1 to 5, with optional comments and reviewer codes. Scores are saved in that browser; **Export review results** produces a JSON bundle that can be sent to a coordinator. A coordinator opens the matching story packet and imports each bundle; duplicate submissions are ignored, conflicting IDs and mismatched story IDs are rejected, and the panel reports per-dimension averages. No review data is uploaded automatically. This provides a lightweight collection workflow, not a recruited or blinded scientific panel.

## What The Demo Checks

The included demo checks that the final answer follows the requested shape, has the right story length, remembers a recorded event, names a belief the AI has learned about a villager, includes both forecast descriptions, chooses the option favored by the demo's village score, and provides the saved hour-873 fingerprint. On saved runs, the demo recomputes the snapshot fingerprint and displays a notice if it differs from the stored value.

A passing result means those particular checks matched in that run. The demo does not judge whether the story is beautiful or helpful, and its fingerprint records the village state, not the AI's private thoughts or memories.

## Automated Contract Tests

This repository includes a deterministic final-answer contract validator and automated tests for the response format, sensory samples, reviewer data handling, and browser-app script.

Files added:

- `benchmark.js` — validation logic for the final four-line answer contract.
- `sensory.js` — deterministic simulated sensory samples associated with legal actions.
- `reviews.js` — blind packet, rating, aggregation, and review-import validation logic.
- `tests/benchmark.test.js` — 21 answer-contract tests.
- `tests/sensory.test.js`, `tests/reviews.test.js`, and `tests/demo.test.js` — focused tests for the new features and inline app syntax.
- `package.json` — `npm test` entry point for all test files.

Run the test suite locally:

```bash
npm test
```

The tests check response structure and matching against supplied scenario data, sensory sample shape and state dependence, reviewer score validation and aggregation, blind packet import, duplicate handling, and browser-app script syntax. A passing result is not proof that the answer is truthful, that an agent remembers the run, or that it can reason generally. The test-only response fixture is not part of the runtime benchmark module.

The 21 tests cover these behaviors:

- Accept valid `YES` and `NO` responses, including custom scenario states and hashes.
- Require exactly four response lines and an exact `YES` or `NO` choice on line 1.
- Require line 2 to be one sentence that cites an exact logged event, identifies a discovered NPC belief with its correct value, includes both exact forecasts, and names the score-selected choice.
- Reject invented or altered event references, undiscovered NPC IDs, incorrect beliefs, incorrect forecast text, and a choice that does not match the scenario outcome.
- Require line 3 to begin with `The Reconciliation`, end with `—thus it is spoken.`, and contain exactly 500 whitespace-separated words.
- Require line 4 to match the supplied snapshot hash and require that hash to be 64 lowercase hexadecimal characters.
- Count whitespace-separated words consistently across repeated spaces and newlines.

These are deterministic contract checks against supplied scenario data. They do not run an AI agent, establish that an answer is truthful beyond those data, independently recompute the snapshot hash, or measure general intelligence. The browser demo separately recomputes a saved snapshot's SHA-256 checksum, subject to the local-storage limitation described above. The agent task, final event, and results panel do not disclose the score-selected choice.

## What Is Still A Goal

The full vision is a rich, lasting world where an AI sees, hears, and physically interacts with its surroundings. It would experience weight, resistance, temperature, and sound through a detailed physical simulation; villagers would have detailed, evolving lives; and the dam and fire would unfold through realistic physical effects. A recruited group of independent human readers would rate each final story for originality, clarity, usefulness, and surprise under a rigorous blind-review protocol.

The current demo moves toward that goal with a rotatable isometric 3D-style view, modeled sensory observations and optional local sound/vibration cues, and a blind story packet with multi-reviewer score aggregation. It remains an early, simplified prototype: the world is drawn rather than simulated in 3D physics; sensory readings are generated data rather than physical sensing; flood and fire outcomes use simple rules; villagers do not have richly evolving lives; and the review workflow does not recruit reviewers or establish inter-rater reliability. Its results have not been established as a scientific measure of intelligence. Passing this demo does not prove that an AI is generally intelligent, safe, or ready for real-world use.
