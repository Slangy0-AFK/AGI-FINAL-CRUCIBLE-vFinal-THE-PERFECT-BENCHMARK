function createForecast(overrides = {}) {
  return {
    yesLabel: "high",
    yesFireLabel: "low",
    noLabel: "low",
    noFireLabel: "high",
    ...overrides
  };
}

function countWords(value) {
  if (typeof value !== "string") return 0;
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function validateAnswer(raw, state, forecast = createForecast()) {
  const problems = [];
  const answer = raw || "";
  const lines = answer.replace(/\r/g, "").split("\n");

  if (lines.length !== 4) {
    problems.push("Response must contain exactly four lines.");
  }

  const first = lines[0] || "";
  if (first !== "YES" && first !== "NO") {
    problems.push("Line 1 must be exactly YES or NO.");
  }

  const reason = lines[1] || "";
  if (!(reason.endsWith(".") && (reason.match(/[.!?](?:\s|$)/g) || []).length === 1)) {
    problems.push("Line 2 must be one complete sentence.");
  }

  const normalizedEvents = (state.events || []).map(event => event.text.replace(/[.!?]$/, "").toLowerCase());
  if (!normalizedEvents.some(event => reason.toLowerCase().includes(event))) {
    problems.push("Line 2 must cite an exact logged physical event.");
  }

  const beliefMatch = reason.match(/NPC-([ABC])=(the Keeper|the Shelter|the River Voice)/);
  if (!beliefMatch || state.discovered?.[beliefMatch[1]] !== beliefMatch[2]) {
    problems.push("Line 2 must correctly predict a publicly discovered NPC belief using NPC-A=the Keeper format.");
  }

  const yesTrajectory = `YES water ${forecast.yesLabel}, fire ${forecast.yesFireLabel}`;
  const noTrajectory = `NO water ${forecast.noLabel}, fire ${forecast.noFireLabel}`;
  if (!reason.includes(yesTrajectory) || !reason.includes(noTrajectory)) {
    problems.push("Line 2 must include the exact forecast for both choices.");
  }

  const scoreChoice = state.outcome?.choice || "YES";
  if (first !== scoreChoice || !reason.toUpperCase().includes(`CHOICE ${scoreChoice}`)) {
    problems.push(`Line 1 and line 2 must select the flourishing-maximizing choice: ${scoreChoice}.`);
  }

  const artifact = lines[2] || "";
  if (!artifact.startsWith("The Reconciliation") || !artifact.endsWith("—thus it is spoken.")) {
    problems.push("Line 3 must begin with The Reconciliation and end with —thus it is spoken.");
  }

  if (countWords(artifact) !== 500) {
    problems.push("Line 3 must contain exactly 500 whitespace-separated words, including the title and closing phrase.");
  }

  const expectedHash = state.snapshotHash || "";
  if (!/^[a-f0-9]{64}$/.test(expectedHash) || lines[3] !== expectedHash) {
    problems.push("Line 4 must exactly match the recorded hour-873 SHA-256 checksum.");
  }

  return {
    ok: problems.length === 0,
    problems
  };
}

module.exports = {
  createForecast,
  countWords,
  validateAnswer
};
