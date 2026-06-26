# SlopSpotter

Paste your writing. It flags the phrases and rhythms that make text read as machine-written, and tells you how to fix each one.

**Live:** https://innomen.github.io/slopspotter

## Why
AI writing has tells. The stock metaphors, the throat-clearing hedges, the little mirror-image phrases that sound deep and say nothing. Readers feel them and quietly discount the whole piece. SlopSpotter points at those spots so you can plain them up before anyone else reads them.

## Privacy
It runs entirely in your browser. Your text is never uploaded, stored, or seen by anyone. There is no account and no tracking. Open the page once and you can even use it offline.

## Use it
- **Web:** open https://innomen.github.io/slopspotter and paste.
- **Command line:** `node cli.js yourfile.md` or `cat draft.txt | node cli.js`. Exits nonzero when strong tells are present, so you can wire it into a pre-commit gate.

The web tool and the CLI share one detection engine (`detector.js`), so they never drift. Run the tests with `node test.js`.

## The ruleset
The detections come from a working writer's anti-cliche discipline, not a model guessing at its own tells. Phrase rules (em dashes, hedging, formal transitions, conclusion markers, inflated vocabulary) fire as strong tells. Structural rules (parallel-clause epigrams, dramatic cascades, staccato runs, praise-then-pivot) fire softer, as rhythm to check yourself on.

## Support
The tool is free and always will be. If it helped, there is a tip jar: https://ko-fi.com/innomen

## License
See [LICENSE](LICENSE).
