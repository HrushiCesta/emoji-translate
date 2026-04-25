import { useState, useImperativeHandle, forwardRef, useMemo } from 'react'
import { getAllEmojiForWord } from '../lib/emojiTranslate'

const SYMBOLS = '!"#$%&\'()*+,-./:;<=>?@[]^_`{|}~'

/**
 * Strips leading punctuation from a word, returning the stripped characters
 * and the remaining word.
 * @param {string} word
 * @returns {{ firstSymbol: string, word: string }}
 */
function stripLeadingSymbols(word) {
  let firstSymbol = ''
  while (word.length > 0 && SYMBOLS.indexOf(word[0]) !== -1) {
    firstSymbol += word[0]
    word = word.slice(1)
  }
  return { firstSymbol, word }
}

/**
 * Strips trailing punctuation from a word, returning the stripped characters
 * and the remaining word.
 * @param {string} word
 * @returns {{ lastSymbol: string, word: string }}
 */
function stripTrailingSymbols(word) {
  let lastSymbol = ''
  while (word.length > 0 && SYMBOLS.indexOf(word[word.length - 1]) !== -1) {
    lastSymbol = word[word.length - 1] + lastSymbol
    word = word.slice(0, word.length - 1)
  }
  return { lastSymbol, word }
}

/**
 * Builds the flat list of word descriptors from the input text.
 * Each descriptor carries enough info to render a span or select,
 * and to reconstruct the full output string.
 *
 * @param {string} text
 * @returns {Array<{
 *   key: string,
 *   type: 'span' | 'select' | 'br',
 *   display: string,         // for 'span': the rendered text
 *   options: string[],       // for 'select': the option values (each already wrapped with symbols + space)
 *   defaultValue: string,    // for 'select': the initially selected option
 * }>}
 */
function buildWordDescriptors(text) {
  const descriptors = []
  const lines = text.split('\n')
  let wordIndex = 0

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx]

    // Skip empty lines (but still emit a <br /> for non-last lines)
    if (line.trim() === '') {
      if (lineIdx < lines.length - 1) {
        descriptors.push({ key: `br-${lineIdx}`, type: 'br' })
      }
      continue
    }

    const words = line.split(' ')

    for (let i = 0; i < words.length; i++) {
      const rawWord = words[i]

      // Strip leading symbols
      let { firstSymbol, word: stripped } = stripLeadingSymbols(rawWord)
      // Strip trailing symbols
      let { lastSymbol, word: core } = stripTrailingSymbols(stripped)

      const translations = getAllEmojiForWord(core)
      const key = `word-${lineIdx}-${wordIndex}`
      wordIndex++

      if (translations === '' || translations.length === 0) {
        // No translation — render original word with punctuation restored
        descriptors.push({
          key,
          type: 'span',
          display: firstSymbol + core + lastSymbol + ' ',
        })
      } else if (translations.length === 1) {
        // Exactly one translation — render as a span
        descriptors.push({
          key,
          type: 'span',
          display: firstSymbol + translations[0] + lastSymbol + ' ',
        })
      } else {
        // Multiple translations — render as a <select>
        const options = translations.map(
          (emoji) => firstSymbol + emoji + lastSymbol + ' '
        )
        descriptors.push({
          key,
          type: 'select',
          options,
          defaultValue: options[0],
        })
      }
    }

    // After each line, emit a line break (except after the very last line)
    if (lineIdx < lines.length - 1) {
      descriptors.push({ key: `br-${lineIdx}`, type: 'br' })
    }
  }

  return descriptors
}

/**
 * A controlled <select> for a single word with multiple emoji options.
 * Calls onSelect(value) whenever the user picks a different option.
 */
function WordSelect({ descriptor, value, onSelect }) {
  return (
    <select
      value={value}
      onChange={(e) => onSelect(descriptor.key, e.target.value)}
    >
      {descriptor.options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  )
}

/**
 * EmojiOutput renders the emoji-translated version of `text`.
 *
 * For words with a single translation (or no translation), a <span> is shown.
 * For words with multiple possible translations, a <select> lets the user pick.
 *
 * A ref can be forwarded to this component; calling ref.current.getOutputText()
 * returns the current full output string (reflecting any <select> choices the
 * user has made), which App.jsx uses for copy-to-clipboard.
 *
 * @param {{ text: string }} props
 * @param {React.Ref} ref
 */
const EmojiOutput = forwardRef(function EmojiOutput({ text }, ref) {
  // Derive the word descriptors from the current text (memoised so we only
  // recompute when text changes).
  const descriptors = useMemo(() => buildWordDescriptors(text), [text])

  // Track the currently selected option for each <select>, keyed by descriptor key.
  // When `text` changes and descriptors are rebuilt we reset by deriving the
  // initial state from the new descriptors inside the render cycle.
  const [selections, setSelections] = useState(() => {
    const initial = {}
    for (const d of descriptors) {
      if (d.type === 'select') {
        initial[d.key] = d.defaultValue
      }
    }
    return initial
  })

  // Keep `selections` in sync when text (and therefore descriptors) changes:
  // any key that appears in the new descriptors but not in selections gets its
  // default value; stale keys are implicitly ignored when reading.
  // We do this via a derived-state pattern without an effect to avoid an extra
  // render cycle on first mount.
  const currentSelections = useMemo(() => {
    const merged = {}
    for (const d of descriptors) {
      if (d.type === 'select') {
        merged[d.key] = selections[d.key] !== undefined
          ? selections[d.key]
          : d.defaultValue
      }
    }
    return merged
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [descriptors])

  // Expose getOutputText() to parent via ref so App.jsx can build the clipboard string.
  useImperativeHandle(ref, () => ({
    getOutputText() {
      return descriptors
        .map((d) => {
          if (d.type === 'span') return d.display
          if (d.type === 'select') return currentSelections[d.key] ?? d.defaultValue
          if (d.type === 'br') return '\n'
          return ''
        })
        .join('')
    },
  }), [descriptors, currentSelections])

  function handleSelect(key, value) {
    setSelections((prev) => ({ ...prev, [key]: value }))
  }

  // Render
  const elements = descriptors.map((d) => {
    if (d.type === 'span') {
      return <span key={d.key}>{d.display}</span>
    }
    if (d.type === 'select') {
      return (
        <WordSelect
          key={d.key}
          descriptor={d}
          value={currentSelections[d.key] ?? d.defaultValue}
          onSelect={handleSelect}
        />
      )
    }
    if (d.type === 'br') {
      return <br key={d.key} />
    }
    return null
  })

  return <div>{elements}</div>
})

export default EmojiOutput
