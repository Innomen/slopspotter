// AI-Tell detector engine. Pure, no network, no deps.
// Usable in the browser (window.TellDetector) and in Node (require) for tests.
// Ruleset distilled from a working writer's anti-AI-cliche discipline.
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.TellDetector = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // --- helpers ---------------------------------------------------------------
  function* matchAll(re, text) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      yield m;
      if (m.index === re.lastIndex) re.lastIndex++; // avoid zero-width loop
    }
  }
  function splitSentences(text) {
    // returns [{text, start, end}] with absolute offsets
    const out = [];
    const re = /[^.!?]*[.!?]+|\S[^.!?]*$/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      const raw = m[0];
      const lead = raw.length - raw.replace(/^\s+/, "").length;
      const start = m.index + lead;
      const trimmed = raw.trim();
      if (trimmed) out.push({ text: trimmed, start, end: start + trimmed.length });
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    return out;
  }
  const words = (s) => (s.trim().match(/\b[\w']+\b/g) || []).length;

  // --- phrase rules (high confidence) ---------------------------------------
  // severity: "tell" (strong), "soft" (context-dependent, may be a false hit)
  const phraseRules = [
    {
      id: "em-dash",
      label: "Em dash",
      severity: "tell",
      re: /—|–/g,
      why: "The em/en dash is the single most common machine-writing tell. Real keyboards rarely produce one.",
      suggestion: "Use a period, a semicolon, or parentheses. Split the thought into two sentences.",
    },
    {
      id: "spaced-hyphen",
      label: "Spaced hyphen as a dash",
      severity: "soft",
      re: / - (?=[a-z(])/g,
      why: "A space-hyphen-space used to join clauses is an em dash in disguise.",
      suggestion: "Replace with a period or parentheses.",
    },
    {
      id: "inflation",
      label: "Metaphor inflation",
      severity: "soft",
      re: /\b(delve|delving|delves|tapestry|landscape|realm|underscore[sd]?|showcase[sd]?|testament to|ever[- ]evolving|fast[- ]paced)\b/gi,
      why: "Inflated stock metaphors. AI reaches for these; they say nothing.",
      suggestion: "Use the plain noun. 'The political landscape' becomes 'politics'. (Ignore if literal.)",
    },
    {
      id: "hedging",
      label: "Hedging / throat-clearing",
      severity: "tell",
      re: /\b(it could be argued|it (?:is|'s) worth noting|it should be noted|it bears mentioning|one could argue|some might (?:say|argue)|arguably|it (?:is|'s) important to note)\b/gi,
      why: "Filler that delays the claim. The hedge adds nothing the sentence needs.",
      suggestion: "Delete it and make the point directly.",
    },
    {
      id: "transition",
      label: "Formal transition",
      severity: "tell",
      re: /(^|[.!?]\s+|\n\s*)(Moreover|Furthermore|However|That said|To be sure|Needless to say|Indeed|Additionally|Consequently|Nevertheless)\b/g,
      why: "Stiff connective tissue. Human writing flows between paragraphs without announcing the turn.",
      suggestion: "Delete it, or start a new paragraph.",
    },
    {
      id: "conclusion",
      label: "Conclusion marker",
      severity: "tell",
      re: /\b(In conclusion|Ultimately|At the end of the day|All in all|In summary|To sum up|In the end)\b/gi,
      why: "Signposting the ending instead of just ending.",
      suggestion: "Cut it. Make the final point and stop.",
    },
    {
      id: "worth-x",
      label: "Meta-praise ('worth X-ing')",
      severity: "tell",
      re: /\bworth (engaging|noting|taking seriously|considering|mentioning|exploring|examining)\b/gi,
      why: "Praising the topic instead of addressing it. A classic AI throat-clear.",
      suggestion: "Drop the praise and engage the thing directly.",
    },
    {
      id: "corporate",
      label: "Corporate AI vocabulary",
      severity: "soft",
      re: /\b(leverage|seamless(?:ly)?|robust|game[- ]?changer|dive into|deep dive|embark|elevate|unlock|navigate the|in the realm of|when it comes to|plays? a (?:crucial|vital|key|pivotal) role|a wealth of|cutting[- ]edge|harness(?:ing)?)\b/gi,
      why: "Press-release vocabulary. Reads as generated marketing copy.",
      suggestion: "Say the plain version. 'Leverage' becomes 'use'.",
    },
    {
      id: "not-only",
      label: "'Not only... but also'",
      severity: "soft",
      re: /\bnot only\b[^.?!]*\bbut(?: also)?\b/gi,
      why: "An inflation frame the model overuses to sound balanced.",
      suggestion: "Make the two claims as two plain statements.",
    },
  ];

  // --- structural rules (lower confidence, flagged "maybe") ------------------
  function structuralFindings(text) {
    const found = [];
    const sents = splitSentences(text);

    // 1. parallel-clause epigram: "X, not Y." fragments and "It's not X, it's Y."
    for (const m of matchAll(/\b[\w']+,\s+not\s+(?:[\w']+\s+){0,2}[\w']+[.;!?]/g, text)) {
      found.push({
        id: "epigram",
        label: "Parallel-clause epigram",
        severity: "maybe",
        start: m.index,
        end: m.index + m[0].length,
        match: m[0],
        why: "The 'X, not Y' mirror reads as machine-poetry trying to sound profound through symmetry.",
        suggestion: "Say what you mean in one sentence, or commit to one half and drop the other.",
      });
    }
    for (const m of matchAll(/\bit(?:'s| is) not [^.?!,]+,\s*it(?:'s| is)\b/gi, text)) {
      found.push({
        id: "epigram",
        label: "Parallel-clause epigram",
        severity: "maybe",
        start: m.index,
        end: m.index + m[0].length,
        match: m[0],
        why: "'It's not X, it's Y' is a symmetry tic. The cadence is the tell even when the words are fine.",
        suggestion: "State the actual point plainly.",
      });
    }
    // adjacent short sentences where the second negates the first ("X is real. Y is not Z.")
    for (let i = 0; i < sents.length - 1; i++) {
      const a = sents[i], b = sents[i + 1];
      const copula = /\b(is|are|was|were)\b/;
      const neg = /\bnot\b|n't\b/;
      if (words(a.text) <= 7 && words(b.text) <= 7 && Math.abs(words(a.text) - words(b.text)) <= 3 &&
          copula.test(a.text) && !neg.test(a.text) && copula.test(b.text) && neg.test(b.text)) {
        found.push({
          id: "epigram",
          label: "Mirrored declarative + negation",
          severity: "maybe",
          start: a.start,
          end: b.end,
          match: text.slice(a.start, b.end),
          why: "Two short mirrored sentences, one asserting and one negating. A signature AI rhythm.",
          suggestion: "Join into one thought, or keep only the half that carries the meaning.",
        });
      }
    }

    // 2. dramatic cascade / rolling triad: the "the X, the Y, the Z" escalation.
    // A plain or parenthetical enumeration ("a, b, c, d") is normal list-making, NOT a
    // cascade, so we ignore parenthetical groups and require the repeated "the ..." parallel.
    for (const s of sents) {
      const main = s.text.replace(/\([^)]*\)/g, " ");
      const theRuns = (main.match(/\bthe \w+/gi) || []).length;
      const commas = (main.match(/,/g) || []).length;
      if (theRuns >= 3 && commas >= 2) {
        const chunks = main.split(",").map((c) => words(c));
        const shortChunks = chunks.filter((w) => w > 0 && w <= 5).length;
        if (shortChunks >= 3) {
          found.push({
            id: "cascade",
            label: "Dramatic cascade / rolling list",
            severity: "maybe",
            start: s.start,
            end: s.end,
            match: s.text,
            why: "An escalating list of short parallel clauses reads like an action-movie trailer.",
            suggestion: "Calmly state the position in one plain sentence.",
          });
        }
      }
    }

    // 3. staccato run: 3+ consecutive very short sentences
    let runStart = -1, runCount = 0, runEnd = -1;
    for (let i = 0; i < sents.length; i++) {
      if (words(sents[i].text) <= 5) {
        if (runCount === 0) runStart = sents[i].start;
        runCount++; runEnd = sents[i].end;
      } else {
        if (runCount >= 3) pushStaccato();
        runCount = 0;
      }
    }
    if (runCount >= 3) pushStaccato();
    function pushStaccato() {
      found.push({
        id: "staccato",
        label: "Staccato run",
        severity: "maybe",
        start: runStart,
        end: runEnd,
        match: text.slice(runStart, runEnd),
        why: "A stack of very short sentences manufactures drama even when each one is plain.",
        suggestion: "Compress related clauses into one flowing sentence.",
      });
    }

    // 4. praise-then-pivot: praise adjective then a 'but/however' turn
    for (const s of sents) {
      if (/\b(sharper|stronger|compelling|clever|elegant|powerful|impressive|interesting|valid|fair|smart|insightful)\b/i.test(s.text) &&
          /\b(but|however)\b/i.test(s.text)) {
        found.push({
          id: "praise-pivot",
          label: "Praise-then-pivot",
          severity: "maybe",
          start: s.start,
          end: s.end,
          match: s.text,
          why: "Conceding ground only to set up a rebuttal. The rhythm is an AI tell even without a banned phrase.",
          suggestion: "Engage the new content directly, or give credit without the pivoting 'but'.",
        });
      }
    }

    return found;
  }

  // --- main ------------------------------------------------------------------
  function detectTells(text) {
    text = String(text || "");
    const findings = [];
    for (const rule of phraseRules) {
      for (const m of matchAll(rule.re, text)) {
        // for transition rule the actual word is in group 2
        const g = rule.id === "transition" ? m[2] : m[0];
        const start = rule.id === "transition" ? m.index + m[0].indexOf(g) : m.index;
        findings.push({
          id: rule.id, label: rule.label, severity: rule.severity,
          start, end: start + g.length, match: g,
          why: rule.why, suggestion: rule.suggestion,
        });
      }
    }
    for (const f of structuralFindings(text)) findings.push(f);
    findings.sort((a, b) => a.start - b.start || b.end - a.end);
    return findings;
  }

  return { detectTells, _phraseRules: phraseRules };
});
