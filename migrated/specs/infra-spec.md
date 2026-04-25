# Infrastructure Spec

## Runtime
- Language: JavaScript (Node.js 20 LTS) — React 18 + Vite 5
- Base image: `node:20-alpine`

## Dependencies

### Production (runtime)
```
react@18.3.1
react-dom@18.3.1
```

### Dev / Build
```
vite@5.4.0
@vitejs/plugin-react@4.3.1
vitest@2.1.0
@testing-library/react@16.0.0
@testing-library/jest-dom@6.5.0
@testing-library/user-event@14.5.2
jsdom@25.0.0
```

> **Note:** The original project depended on the npm package `emojilib@^2.0.0` for its emoji lookup data. The workspace already contains `extension/emojis.json`, which is the full emojilib v2 data file (same structure: `{ [emojiName]: { keywords, char, category } }`). The migrated code MUST load this local JSON file directly — do NOT add `emojilib` to the manifest. The `tape` test runner is replaced by `vitest`.

## Network
- Port: 5173 (Vite dev server default)
- Protocol: HTTP

## Environment Variables
No environment variables required.

## External Services
No external services required.
