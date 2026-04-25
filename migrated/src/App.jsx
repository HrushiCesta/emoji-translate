import { useState, useCallback, useRef } from 'react'
import EmojiOutput from './components/EmojiOutput'
import './App.css'

export default function App() {
  const [inputText, setInputText] = useState(
    'OMG!!! The house is on fire and the cat is eating all the donuts!'
  )
  const [copyLabel, setCopyLabel] = useState('Copy to clipboard')
  const outputRef = useRef(null)

  const handleCopy = useCallback(() => {
    const text = outputRef.current ? outputRef.current.getOutputText() : ''

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => {
          setCopyLabel('Done!')
          setTimeout(() => setCopyLabel('Copy to clipboard'), 1000)
        },
        (err) => {
          console.error(err)
          setCopyLabel('Oops, error copying :(')
          setTimeout(() => setCopyLabel('Copy to clipboard'), 1000)
        }
      )
    } else {
      // Fallback: use a hidden textarea + execCommand
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'absolute'
      ta.style.opacity = '0'
      ta.style.bottom = '0'
      ta.style.left = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      try {
        const success = document.execCommand('copy')
        setCopyLabel(success ? 'Done!' : 'Oops, error copying :(')
      } catch (err) {
        console.error(err)
        setCopyLabel('Oops, error copying :(')
      }
      document.body.removeChild(ta)
      setTimeout(() => setCopyLabel('Copy to clipboard'), 1000)
    }
  }, [])

  return (
    <div className="container">
      <h1>From 🇬🇧</h1>
      <p className="note">(just start typing!)</p>
      <textarea
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
      />
      <br /><br />
      <h1>
        To ✨emoji✨{' '}
        <button onClick={handleCopy}>{copyLabel}</button>
      </h1>
      <EmojiOutput text={inputText} ref={outputRef} />
      <div id="footer">
        <p>
          made with <span className="red">❤︎</span> by{' '}
          <a href="https://twitter.com/notwaldorf">monica</a>.{' '}
          find this on{' '}
          <a href="https://github.com/notwaldorf/emoji-translate">github</a>
        </p>
      </div>
    </div>
  )
}
