// Node test for the detector engine. Run: node test.js
const { detectTells } = require("./detector.js");

let pass = 0, fail = 0;
function has(text, id, shouldHave = true) {
  const ids = detectTells(text).map((f) => f.id);
  const ok = ids.includes(id) === shouldHave;
  (ok ? pass++ : fail++);
  console.log(`${ok ? "PASS" : "FAIL"}  ${shouldHave ? "detects" : "ignores"} ${id.padEnd(13)} :: "${text.slice(0, 52)}${text.length > 52 ? "…" : ""}"`);
  if (!ok) console.log(`        got: [${ids.join(", ")}]`);
}

// --- should fire ---
has("The framework — though radical — works.", "em-dash");
has("This matters, it could be argued, for everyone.", "hedging");
has("Moreover, the data supports this.", "transition");
has("In conclusion, the evidence is clear.", "conclusion");
has("Let us delve into the rich tapestry of history.", "inflation");
has("This point is worth taking seriously.", "worth-x");
has("We can leverage robust, seamless solutions.", "corporate");
has("This is a door, not a room.", "epigram");
has("The methods are real. The destination is not promised.", "epigram");
has("It's not a tool, it's a movement.", "epigram");
has("The killer robot, the drone, the cold machine, the end.", "cascade");
has("Stop. Look here. Breathe now. It ends.", "staccato");
has("That move is sharper, but it still fails.", "praise-pivot");
has("This idea is not only bold but also true.", "not-only");

// --- should NOT fire (clean human prose, avoid false positives) ---
has("I went to the store and bought some bread for dinner.", "em-dash", false);
has("The cat sat on the mat while the rain kept falling outside.", "epigram", false);
has("She runs a small shop downtown and knows every regular by name.", "cascade", false);
has("Phrase rules (em dashes, hedging, formal transitions, conclusion markers).", "cascade", false);
has("I bought apples, pears, plums, and grapes at the market today.", "cascade", false);
has("The next move is the backlog (markdown and list false positives), and then product two.", "cascade", false);
has("He paid twenty dollars for a used paperback he had wanted for years.", "hedging", false);
has("We met for coffee and talked about the new job for an hour.", "transition", false);
has("The report covers three regions and was filed on Tuesday.", "conclusion", false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
