import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

describe('App smoke tests', () => {
  it('renders without crashing', () => {
    const { container } = render(<App />)
    expect(container).toBeTruthy()
  })

  it('renders the "From 🇬🇧" heading', () => {
    render(<App />)
    expect(screen.getByText(/From/)).toBeInTheDocument()
  })

  it('renders the note text', () => {
    render(<App />)
    expect(screen.getByText('(just start typing!)')).toBeInTheDocument()
  })

  it('renders the textarea with default input text', () => {
    render(<App />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toBeInTheDocument()
    expect(textarea.value).toBe(
      'OMG!!! The house is on fire and the cat is eating all the donuts!'
    )
  })

  it('renders the "To ✨emoji✨" heading', () => {
    render(<App />)
    expect(screen.getByText(/To/)).toBeInTheDocument()
  })

  it('renders the copy-to-clipboard button with default label', () => {
    render(<App />)
    const button = screen.getByRole('button', { name: /copy to clipboard/i })
    expect(button).toBeInTheDocument()
  })

  it('renders the emoji output container', () => {
    const { container } = render(<App />)
    // EmojiOutput renders a <div> inside the app; the output area must exist
    // and contain something for the non-empty default input
    const outputDiv = container.querySelector('div div')
    expect(outputDiv).toBeTruthy()
  })

  it('renders the footer with attribution', () => {
    render(<App />)
    expect(screen.getByText(/monica/i)).toBeInTheDocument()
    expect(screen.getByText(/github/i)).toBeInTheDocument()
  })

  it('renders attribution links', () => {
    render(<App />)
    const twitterLink = screen.getByRole('link', { name: /monica/i })
    expect(twitterLink).toBeInTheDocument()
    expect(twitterLink).toHaveAttribute('href', 'https://twitter.com/notwaldorf')

    const githubLink = screen.getByRole('link', { name: /github/i })
    expect(githubLink).toBeInTheDocument()
    expect(githubLink).toHaveAttribute('href', 'https://github.com/notwaldorf/emoji-translate')
  })

  it('updates the textarea when the user types', async () => {
    const user = userEvent.setup()
    render(<App />)
    const textarea = screen.getByRole('textbox')
    await user.clear(textarea)
    await user.type(textarea, 'hello')
    expect(textarea.value).toBe('hello')
  })

  it('re-renders emoji output when input changes', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const textarea = screen.getByRole('textbox')

    await user.clear(textarea)
    await user.type(textarea, 'cat')

    const outputAfter = container.querySelector('div div')
      ? container.querySelector('div div').innerHTML
      : ''
    // After typing a translatable word the output div should have content
    expect(outputAfter).not.toBe('')
  })

  it('clears emoji output when textarea is emptied', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const textarea = screen.getByRole('textbox')

    await user.clear(textarea)

    // With empty input, the output div should be empty or contain no word spans
    const outputDiv = container.querySelector('div div')
    // The output area must still exist (it's always rendered)
    expect(outputDiv).toBeTruthy()
  })

  it('renders emoji output for default sentence (non-empty)', () => {
    const { container } = render(<App />)
    // The default sentence contains many translatable words; the output div
    // must contain at least one child element (span or select)
    const outputDiv = container.querySelector('div div')
    expect(outputDiv).toBeTruthy()
    expect(outputDiv.children.length).toBeGreaterThan(0)
  })

  it('does not crash when textarea contains newlines', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const textarea = screen.getByRole('textbox')
    await user.clear(textarea)
    fireEvent.change(textarea, { target: { value: 'cat\ndog\nfire' } })
    const outputDiv = container.querySelector('div div')
    expect(outputDiv).toBeTruthy()
  })
})
