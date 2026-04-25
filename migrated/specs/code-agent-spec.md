# Code Generation Spec

## Dependency Map

- `src/lib/emojiTranslate.js` → reads → `src/data/emojis.json` (local copy of emojilib v2 data)
- `src/components/EmojiOutput.jsx` → imports → `src/lib/emojiTranslate.js` (`getAllEmojiForWord`, `translateForDisplay`)
- `src/App.jsx` → imports → `src/components/EmojiOutput.jsx`, `src/lib/emojiTranslate.js`
- `src/main.jsx` → imports → `src/App.jsx`
- `src/__tests__/emojiTranslate.test.js` → imports → `src/lib/emojiTranslate.js`

## Conversion Order
1. `extension/emojis.json` → `src/data/emojis.json` — copy verbatim; all other files depend on this data
2. `emoji-translate.js` → `src/lib/emojiTranslate.js` — pure logic, no DOM, no React; must be converted first
3. `src/components/EmojiOutput.jsx` — React component that replaces the DOM-manipulation `translateForDisplay` function; depends on `emojiTranslate.js`
4. `src/App.jsx` — root app component; depends on `EmojiOutput.jsx` and `emojiTranslate.js`
5. `src/main.jsx` — Vite entry point; depends on `App.jsx`
6. `index.html` → `index.html` (Vite root) — minimal Vite HTML shell
7. `package.json` → `package.json` — new manifest with React/Vite deps
8. `vite.config.js` — new Vite config (no source equivalent)
9. `test.js` → `src/__tests__/emojiTranslate.test.js` — port tape tests to vitest

## API Contracts
This is a purely client-side React app with no HTTP endpoints. No API contracts apply.

## Data File Quirks

### `extension/emojis.json`
The file is a single JSON object. Most top-level keys are emoji name strings (e.g. `"grinning"`, `"cat"`) whose values are objects with shape:
```json
{
  "keywords": ["string", ...],
  "char": "😀",
  "category": "people"
}
```

**Quirks the coding agent must handle:**

1. **`"keys"` property** — The root object contains a special key `"keys"` whose value is an **array of strings** (a flat list of all emoji names), NOT an emoji object. The original `emojilib` package exposed this as `emojilib.lib` (the object) and `emojilib.ordered` (the keys array). The migrated code must iterate over the object keys directly (e.g. `Object.keys(allEmoji)`) and skip or ignore the `"keys"` array entry, since it is not an emoji entry.

2. **`"char": null`** — Several custom/GitHub-specific emoji entries (e.g. `"octocat"`, `"shipit"`, `"bowtie"`, `"neckbeard"`, `"metal"`, `"fu"`, `"trollface"`, `"godmode"`, `"goberserk"`, `"finnadie"`, `"feelsgood"`, `"rage1"`–`"rage4"`, `"suspect"`, `"hurtrealbad"`) have `"char": null` instead of a Unicode character. The migrated code must guard against `null` chars — skip any emoji entry where `char` is `null` when building translations.

3. **Duplicate key `"baby"`** — The JSON has `"baby"` defined twice. JavaScript's `JSON.parse` will silently keep only the last definition. This is pre-existing behaviour; no special handling needed.

- Note: All other entries are uniform `{ keywords: string[], char: string, category: string }`.

## File Specs

---

### `extension/emojis.json` → `migrated/src/data/emojis.json`
- Action: **copy** (verbatim — no conversion)
- Conversion strategy: Copy the file as-is. The migrated JS code imports it with `import allEmoji from '../data/emojis.json'` (Vite handles JSON imports natively). See Data File Quirks above for how the consuming code must handle the `"keys"` array and `null` chars.

---

### `emoji-translate.js` → `migrated/src/lib/emojiTranslate.js`
- Module name: `emojiTranslate` (ES module, named exports)
- Classes: none
- Functions / exports:
  - `isMaybeAlreadyAnEmoji(word: string) -> boolean` — returns true if the word contains emoji Unicode ranges
  - `getAllEmojiForWord(originalWord: string) -> string[] | ''` — returns array of all matching emoji chars, or `''` if none
  - `getEmojiForWord(word: string) -> string` — returns a single random emoji for the word
  - `translate(sentence: string, onlyEmoji?: boolean) -> string` — translates a full sentence to emoji string
- Imports required:
  - `import allEmoji from '../data/emojis.json'`
- Cross-file references: none (leaf module)
- Conversion strategy:
  - Replace `const emojilib = require('emojilib')` and `const allEmoji = emojilib.lib` with `import allEmoji from '../data/emojis.json'`.
  - Replace `module.exports.X = X` with `export { isMaybeAlreadyAnEmoji, getAllEmojiForWord, getEmojiForWord, translate }`.
  - **Remove `translateForDisplay`** entirely — this function creates DOM elements (`document.createElement`). In React, this logic is replaced by the `EmojiOutput` component (see below). Do NOT port `translateForDisplay` to this module.
  - When iterating `for (let emoji in allEmoji)`, add a guard: skip the entry if `emoji === 'keys'` (the array quirk) or if `allEmoji[emoji].char === null` (the custom emoji quirk). Specifically: `if (!allEmoji[emoji] || !allEmoji[emoji].char || !allEmoji[emoji].keywords) continue;`
  - All other logic (SYMBOLS constant, isMaybeAlreadyAnEmoji regex ranges, plural/verb forms, hardcoded words like 'i', 'you', 'she', 'he', 'we', 'they', 'am', 'is', 'are', 'thanks', flag length guard) must be preserved exactly.
  - Use ES module `const` / `let` syntax throughout; no `var`.

---

### (new file) → `migrated/src/components/EmojiOutput.jsx`
- Module name: `EmojiOutput`
- Classes: none
- Functions / exports:
  - `EmojiOutput({ text: string }) -> JSX.Element` — default export React component
- Imports required:
  - `import { useState } from 'react'`
  - `import { getAllEmojiForWord } from '../lib/emojiTranslate'`
- Cross-file references:
  - imports `getAllEmojiForWord` from `migrated/src/lib/emojiTranslate.js`
- Conversion strategy:
  This component replaces the `updateOutput()` DOM function and `translateForDisplay()` from the original. It receives the full input `text` string as a prop and renders the translated output reactively.

  **Algorithm (mirrors original `updateOutput` + `translateForDisplay`):**
  1. Split `text` by `'\n'` to get lines; skip empty lines.
  2. For each line, split by `' '` to get words.
  3. For each word:
     - Strip leading/trailing punctuation (characters in `SYMBOLS = '!"#$%&\'()*+,-./:;<=>?@[]^_`{|}~'`) from the word, saving `firstSymbol` and `lastSymbol`.
     - Call `getAllEmojiForWord(strippedWord)`.
     - If result is `''` (no translation), render a `<span>` with the original word + surrounding punctuation + space.
     - If result has exactly 1 emoji, render a `<span>` with `firstSymbol + emoji[0] + lastSymbol + ' '`.
     - If result has multiple emojis, render a `<select>` element where each `<option>` contains `firstSymbol + emoji[i] + lastSymbol + ' '`. The selected value is tracked with `useState` per word (use a unique key per word position).
  4. After each line, render a `<br />`.
  5. The component returns a `<div>` wrapping all the above elements.

  **Key React detail:** Use `key` props on all mapped elements. For the `<select>` elements, use `useState` or a controlled approach so the selected emoji is readable for the copy-to-clipboard feature in `App.jsx`.

  **Copy-to-clipboard:** The `App.jsx` component needs to read the "actual output" (the currently selected option text for selects, or the span text for spans). Implement a `ref` on the output `<div>` in `App.jsx` and walk `children` to build the clipboard string, OR expose a `getOutputText()` function via `useImperativeHandle`. The simplest approach: maintain a `selections` state object in `App.jsx` (keyed by word index) and pass it down, so `App.jsx` can reconstruct the output string without DOM walking.

---

### (new file) → `migrated/src/App.jsx`
- Module name: `App`
- Classes: none
- Functions / exports:
  - `App() -> JSX.Element` — default export root component
- Imports required:
  - `import { useState, useCallback } from 'react'`
  - `import EmojiOutput from './components/EmojiOutput'`
- Cross-file references:
  - imports `EmojiOutput` from `migrated/src/components/EmojiOutput.jsx`
- Conversion strategy:
  Replaces `index.html`'s inline `<script>` blocks. Manages:
  - `inputText` state (string) — initialized to `"OMG!!! The house is on fire and the cat is eating all the donuts!"`
  - `copyLabel` state (string) — initialized to `"Copy to clipboard"`, temporarily set to `"Done!"` or `"Oops, error copying :("` after copy attempt, then reset after 1000ms.
  - Renders:
    - `<h1>From 🇬🇧</h1>`
    - `<p className="note">(just start typing!)</p>`
    - `<textarea>` bound to `inputText` via `onChange`
    - `<h1>To ✨emoji✨ <button onClick={handleCopy}>{copyLabel}</button></h1>`
    - `<EmojiOutput text={inputText} ref={outputRef} />` (or equivalent)
    - Footer with attribution links
  - `handleCopy()` — uses `navigator.clipboard.writeText()` (modern API) as primary, falls back to `document.execCommand('copy')` with a hidden textarea. Reads the current output text from the `EmojiOutput` component.
  - All CSS from `index.html`'s `<style>` block must be moved to `src/App.css` and imported in `App.jsx` with `import './App.css'`. Preserve all original styles exactly (body, .container, h1, textarea, select, button, #footer, .note, .red, a styles, @media query).
  - Google Fonts `Lato` link: add to `index.html` (Vite root) `<head>`.

---

### (new file) → `migrated/src/main.jsx`
- Module name: entry point
- Conversion strategy:
  Standard Vite + React entry point:
  ```jsx
  import React from 'react'
  import ReactDOM from 'react-dom/client'
  import App from './App'

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
  ```

---

### `index.html` → `migrated/index.html`
- Conversion strategy:
  Vite root HTML. Replace the original content with:
  ```html
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, minimum-scale=1.0, initial-scale=1, user-scalable=yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <link rel="icon" type="image/png" href="/logo.png" />
      <link rel="apple-touch-icon" sizes="128x128" href="/logo.png" />
      <link href="https://fonts.googleapis.com/css?family=Lato:300,400" rel="stylesheet" type="text/css" />
      <title>emoji-translate</title>
    </head>
    <body>
      <div id="root"></div>
      <script type="module" src="/src/main.jsx"></script>
    </body>
  </html>
  ```
  All styles move to `src/App.css`. All scripts move to React components.

---

### `package.json` → `migrated/package.json`
- Conversion strategy:
  New manifest. Key fields:
  ```json
  {
    "name": "emoji-translate",
    "version": "1.0.0",
    "private": true,
    "type": "module",
    "scripts": {
      "dev": "vite",
      "build": "vite build",
      "preview": "vite preview",
      "test": "vitest run"
    },
    "dependencies": {
      "react": "^18.3.1",
      "react-dom": "^18.3.1"
    },
    "devDependencies": {
      "@testing-library/jest-dom": "^6.5.0",
      "@testing-library/react": "^16.0.0",
      "@testing-library/user-event": "^14.5.2",
      "@vitejs/plugin-react": "^4.3.1",
      "jsdom": "^25.0.0",
      "vite": "^5.4.0",
      "vitest": "^2.1.0"
    }
  }
  ```
  Do NOT include `emojilib` — data is loaded from local JSON file.
  Do NOT include `tape` or `webpack`.

---

### (new file) → `migrated/vite.config.js`
- Conversion strategy:
  ```js
  import { defineConfig } from 'vite'
  import react from '@vitejs/plugin-react'

  export default defineConfig({
    plugins: [react()],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/__tests__/setup.js'],
    },
  })
  ```

---

### (new file) → `migrated/src/__tests__/setup.js`
- Conversion strategy:
  ```js
  import '@testing-library/jest-dom'
  ```

---

### `test.js` → `migrated/src/__tests__/emojiTranslate.test.js`
- Module name: test suite for `emojiTranslate`
- Imports required:
  - `import { describe, it, expect } from 'vitest'`
  - `import { isMaybeAlreadyAnEmoji, getAllEmojiForWord, getEmojiForWord, translate } from '../lib/emojiTranslate'`
- Conversion strategy:
  Port all `tape` tests to `vitest` `describe`/`it`/`expect` blocks. Mapping:
  - `test('name', fn)` → `describe('name', () => { it('...', () => { ... }) })`
  - `t.equal(actual, expected, msg)` → `expect(actual).toBe(expected)` (or `.toEqual` for arrays)
  - `t.notEqual(actual, expected, msg)` → `expect(actual).not.toBe(expected)`
  - `t.end()` → remove (not needed in vitest)

  Port all 8 test groups exactly:
  1. `isMaybeAlreadyAnEmoji` — 4 assertions (batman=false, 🐳=true, 🤞🏿=true, 👩🏽‍🏫=true)
  2. `getAllEmojiForWord` — 5 assertions (👀 passthrough, cat length>2, 🐱 in cats, 🙀 in cats, 👻 not in cats)
  3. `getEmojiForWord` — 3 assertions (👀 passthrough, cat returns string, cat in allCats list)
  4. `translate` — 3 assertions (sentence with words ≠ '', without words ≠ '', they differ)
  5. `punctuation` — 2 assertions (exclamation marks preserved with words, not preserved without)
  6. `flags` — 3 assertions ('im' stays 'im', 'in' stays 'in', 'yes' not → 🇾🇪)
  7. `hard coded words` — 4 assertions (i am translated, she he is translated, we they are translated, thanks → 🙌)
  8. `ing verbs` — 3 assertions (saving, running, eating all translated)
  9. `omg what is real` — 2 assertions (hi translated, long sentence with onlyEmoji ≠ '')

  Note: `translate.translate('thanks').trim()` should equal `'🙌'` — this is a deterministic assertion since 'thanks' maps to exactly one hardcoded emoji.
