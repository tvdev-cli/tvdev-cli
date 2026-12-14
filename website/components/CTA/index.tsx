'use client'

import { useState } from 'react'
import { styles } from './styles'

export function CTA() {
  return (
    <section className={styles.section}>
      <div
        className={styles.background}
        style={{
          background: 'radial-gradient(ellipse 60% 60% at 50% 100%, rgba(99,102,241,0.14) 0%, transparent 70%)',
        }}
      />
      <h2 className={styles.heading} style={{ letterSpacing: '-0.04em' }}>
        Start shipping to every TV
      </h2>
      <p className={styles.description} style={{ color: 'var(--text-muted)', maxWidth: '46ch', margin: '0 auto 2.5rem' }}>
        One install. Four platforms. No context switching.
      </p>

      <div className={styles.commands}>
        <InstallCmd text="npm install -g unified-tvdevelopment-cli" />
        <InstallCmd text="tvdev" />
      </div>

      <div className={styles.actions}>
        <a
          href="https://github.com/tvdev-cli/tvdev-cli"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.primaryLink}
        >
          View on GitHub
        </a>
        <a
          href="https://www.npmjs.com/package/unified-tvdevelopment-cli"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.secondaryLink}
        >
          npm package
        </a>
      </div>
    </section>
  )
}

function InstallCmd({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div
      className={styles.command}
      style={{ background: 'var(--card)', border: '1px solid var(--border-strong)' }}
    >
      <span style={{ color: 'var(--indigo)' }}>$</span>
      <span className={styles.commandText}>{text}</span>
      <button
        onClick={copy}
        className={styles.copyButton}
        style={{
          color: copied ? 'var(--green)' : 'var(--text-muted)',
          borderColor: copied ? 'var(--green)' : 'var(--border)',
        }}
      >
        {copied ? 'copied!' : 'copy'}
      </button>
    </div>
  )
}
