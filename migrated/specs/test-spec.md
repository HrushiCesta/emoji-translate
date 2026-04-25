# Test Spec

## Test Strategy
This is a client-side React web app (no HTTP server). The core logic (`emojiTranslate.js`) is pure JavaScript and is tested with unit tests. The React components are tested with React Testing Library. Test runner: **vitest** (configured in `vite.config.js` with `environment: 'jsdom'`).

## Unit Tests

### `migrated/src/__tests__/emojiTranslate.test.js`

#### Function: `isMaybeAlreadyAnEmoji`
- Input: `'batman'` → Expected: `false`
- Input: `'🐳'` → Expected: `true`
- Input: `'🤞🏿'` → Expected: `true`
- Input: `'👩🏽‍🏫'` → Expected: `true`
- Edge case: empty string `''` → Expected: `false`

#### Function: `getAllEmojiForWord`
- Input: `'👀'` → Expected: array where `result[0] === '👀'`
- Input: `'cat'` → Expected: array with `length > 2`
- Input: `'cat'` → Expected: array contains `'🐱'`
- Input: `'cat'` → Expected: array contains `'🙀'`
- Input: `'cat'` → Expected: array does NOT contain `'👻'`
- Edge case: `'a'` → Expected: `''` (filtered stop word)
- Edge case: `'it'` → Expected: `''` (filtered stop word)
- Edge case: `'is'` → Expected: `''` (filtered stop word)
- Edge case: `''` (empty string) → Expected: `''`

#### Function: `getEmojiForWord`
- Input: `'👀'` → Expected: `'👀'` (passthrough)
- Input: `'cat'` → Expected: `typeof result === 'string'` is `true`
- Input: `'cat'` → Expected: result is contained in `getAllEmojiForWord('cat')`
- Edge case: word with no translation (e.g. `'xyzzy'`) → Expected: `undefined` (random pick from empty array)

#### Function: `translate`
- Input: `"the house is on fire and the cat is eating the cake"` (no onlyEmoji) → Expected: result is not `''`
- Input: same sentence with `onlyEmoji=true` → Expected: result is not `''`
- Input: same sentence both ways → Expected: the two results are different strings
- Input: `'YES! victory!'` (no onlyEmoji) → Expected: `result.match(/!/g).length === 2` (punctuation preserved)
- Input: `'YES! victory!'` with `onlyEmoji=true` → Expected: `result.match(/!/g) === null` (punctuation stripped)
- Input: `'im'` → Expected: `result.trim() === 'im'` (short word, no flag)
- Input: `'in'` → Expected: `result.trim() === 'in'` (short word, no flag)
- Input: `'i am'` → Expected: result is NOT `'i am'` (hardcoded 'i' and 'am' are translated)
- Input: `'she he is'` → Expected: result is NOT `'she he is'`
- Input: `'we they are'` → Expected: result is NOT `'we they are'`
- Input: `'thanks'` → Expected: `result.trim() === '🙌'` (deterministic hardcoded mapping)
- Input: `'saving'` → Expected: result is NOT `'saving'` (ing-verb detection)
- Input: `'running'` → Expected: result is NOT `'running'`
- Input: `'eating'` → Expected: result is NOT `'eating'`
- Input: `'hi'` → Expected: result is NOT `'hi'`
- Input: `'welcome back, emoji robot! ready to take over the world?'` with `onlyEmoji=true` → Expected: result is NOT `''`

#### Function: `getAllEmojiForWord` — flags guard
- Input: `'yes'` → Expected: result does NOT contain `'🇾🇪'` (flag guard for short words)

---

### `migrated/src/__tests__/App.test.jsx` (smoke test for React component)

#### Component: `App`
- Render test: renders without crashing
  - Input: `<App />`
  - Expected: `screen.getByRole('heading', { name: /From/i })` is in the document
- Textarea test: initial value is the default sentence
  - Expected: `screen.getByRole('textbox').value` contains `"OMG!!!"`
- Translation test: output area is rendered
  - Expected: output container is present in the DOM
- Copy button test: "Copy to clipboard" button is present
  - Expected: `screen.getByRole('button', { name: /copy to clipboard/i })` is in the document
- Input change test: typing in textarea updates output
  - Action: `userEvent.clear(textarea)` then `userEvent.type(textarea, 'cat')`
  - Expected: output area is non-empty

## Integration / Smoke Tests
This is a static React SPA — no HTTP endpoints. Integration testing is done via React Testing Library in the unit test suite above.

## Batch Job Verification
Not applicable — this is a web app, not a batch job.

## Known Inputs for Testing
The following real sample data is hardcoded in the original source and can be used as known-good test inputs:

| Input | Expected behaviour |
|---|---|
| `"OMG!!! The house is on fire and the cat is eating all the donuts!"` | Translates to emoji-rich output (default textarea value) |
| `"the cat is on fire"` | Translates to emoji string (used in original `console.log`) |
| `"thanks"` | Deterministically translates to `"🙌 "` |
| `"im"` | Stays as `"im"` (too short for flag, no keyword match) |
| `"in"` | Stays as `"in"` |
| `"cat"` | Translates to one of: `🐱`, `🐈`, `😸`, `😹`, `😺`, `😻`, `😼`, `😽`, `😾`, `😿`, `🙀` |
| `"i"` | Translates to `😀` or `😊` (hardcoded) |
| `"she"` | Translates to `💁` (hardcoded) |
| `"he"` | Translates to `💁‍♂️` (hardcoded) |
| `"we"` or `"they"` | Translates to `👩‍👩‍👦‍👦` (hardcoded) |
| `"am"` or `"is"` or `"are"` | Translates to `👉` (hardcoded) |

## Test Runner Command
```bash
cd migrated && npm install && npx vitest run
```
