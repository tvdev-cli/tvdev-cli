'use client'

import { useState } from 'react'
import { Icon } from '../Icon'
import { styles } from './styles'

type OS = 'unix' | 'windows'

const CURL_CMD = 'curl -fsSL https://raw.githubusercontent.com/tvdev-cli/tvdev-cli/main/install.sh | bash'
const CURL_BETA = 'curl -fsSL https://raw.githubusercontent.com/tvdev-cli/tvdev-cli/main/install.sh | bash -s -- --beta'
const IWR_CMD = 'iwr -useb https://raw.githubusercontent.com/tvdev-cli/tvdev-cli/main/install.ps1 | iex'
const NPM_CMD = 'npm install -g unified-tvdevelopment-cli'

const checks = [
  'Installs Node.js automatically if missing',
  'Downloads binary from latest GitHub release',
  'Configures PATH — no manual setup',
  'Idempotent — run again to update',
]

export function InstallHero() {
  const [os, setOs] = useState<OS>('unix')
  const [beta, setBeta] = useState(false)

  const primaryCmd = os === 'unix'
    ? (beta ? CURL_BETA : CURL_CMD)
    : IWR_CMD

  return (
    <section className={styles.section}>
      <div
        className={styles.background}
        style={{
          background: `
            radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.22) 0%, transparent 70%),
            radial-gradient(ellipse 50% 40% at 20% 70%, rgba(79,70,229,0.1) 0%, transparent 60%),
            radial-gradient(ellipse 50% 40% at 80% 80%, rgba(99,102,241,0.08) 0%, transparent 60%)
          `,
        }}
      />

      <div className={styles.content}>
        <div
          className={styles.badge}
          style={{
            color: 'var(--indigo-light)',
            background: 'var(--indigo-dim)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <span className={styles.dot} />
          Installation
        </div>

        <h1 className={styles.heading} style={{ letterSpacing: '-0.03em', maxWidth: '22ch' }}>
          Get started{' '}
          <span
            style={{
              background: 'linear-gradient(135deg, #818cf8 0%, #6366f1 40%, #a78bfa 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            in seconds
          </span>
        </h1>

        <p className={styles.description} style={{ color: 'var(--text-muted)', maxWidth: '46ch' }}>
          One command installs everything. No manual configuration required.
        </p>

        <div className={styles.osTabs}>
          {([['unix', 'macOS / Linux'], ['windows', 'Windows']] as [OS, string][]).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setOs(id)}
              className={styles.osTab}
              style={{
                background: os === id ? 'var(--indigo-dim)' : 'transparent',
                borderColor: os === id ? 'var(--indigo)' : 'var(--border)',
                color: os === id ? 'var(--indigo-light)' : 'var(--text-muted)',
                fontWeight: os === id ? 600 : 500,
              }}
            >
              <Icon name={id} size={13} />
              {label}
            </button>
          ))}
        </div>

        <div className={styles.terminal} style={{ border: '1px solid var(--border-strong)' }}>
          <div
            className={styles.terminalHeader}
            style={{ background: '#161b22', borderBottom: '1px solid var(--border)' }}
          >
            <div className={styles.terminalDotRow}>
              {styles.terminalDots.map(dotClass => <div key={dotClass} className={dotClass} />)}
            </div>
            <span className={styles.terminalLanguage} style={{ color: 'var(--text-dim)' }}>
              {os === 'unix' ? 'bash' : 'PowerShell'}
            </span>
            <CopyButton text={primaryCmd} />
          </div>
          <div className={styles.command} style={{ background: '#0d1117' }}>
            <span style={{ color: 'var(--indigo)' }}>{os === 'unix' ? '$' : 'PS>'}</span>
            {' '}
            <span style={{ color: '#c9d1d9' }}>{primaryCmd}</span>
          </div>
        </div>

        {os === 'unix' && (
          <div className={styles.betaRow}>
            <p className={styles.smallText} style={{ color: 'var(--text-dim)' }}>
              {beta && (
                <>
                  Installs latest pre-release from{' '}
                  <a
                    href="https://github.com/tvdev-cli/tvdev-cli/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.externalLink}
                    style={{ color: 'var(--indigo-light)' }}
                  >
                    GitHub releases
                  </a>
                </>
              )}
            </p>
            <button
              onClick={() => setBeta(b => !b)}
              className={styles.betaButton}
              style={{
                borderColor: beta ? 'var(--indigo)' : 'var(--border)',
                color: beta ? 'var(--indigo-light)' : 'var(--text-dim)',
                background: beta ? 'var(--indigo-dim)' : 'transparent',
              }}
            >
              <span
                className={styles.betaDot}
                style={{ background: beta ? 'var(--indigo-light)' : 'var(--text-dim)' }}
              />
              {beta ? 'beta channel' : 'stable channel'}
            </button>
          </div>
        )}

        <div className={styles.checklist}>
          {checks.map(c => (
            <div key={c} className={styles.checklistItem} style={{ color: 'var(--text-muted)' }}>
              <Icon name="check" size={16} />
              {c}
            </div>
          ))}
        </div>

        <div className={styles.divider}>
          <div className={styles.dividerLine} style={{ background: 'var(--border)' }} />
          <span className={styles.dividerText} style={{ color: 'var(--text-dim)' }}>or install via npm</span>
          <div className={styles.dividerLine} style={{ background: 'var(--border)' }} />
        </div>

        <div
          className={styles.npmCommand}
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <span style={{ color: 'var(--indigo)' }}>$</span>
          <span className={styles.flexOne} style={{ color: 'var(--text-muted)' }}>{NPM_CMD}</span>
          <CopyButton text={NPM_CMD} />
        </div>

        <p className={styles.requirement} style={{ color: 'var(--text-dim)' }}>
          Requires Node.js ≥18 ·{' '}
          <a
            href="https://nodejs.org"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.externalLink}
            style={{ color: 'var(--text-dim)' }}
          >
            nodejs.org
          </a>
        </p>

        <div className={styles.actions}>
          <a
            href="https://github.com/tvdev-cli/tvdev-cli"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.primaryLink}
          >
            <Icon name="github" />
            View on GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/unified-tvdevelopment-cli"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.secondaryLink}
          >
            Docs &amp; npm →
          </a>
        </div>
      </div>
    </section>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={copy}
      className={styles.copyButton}
      style={{
        color: copied ? 'var(--green)' : 'var(--text-muted)',
        borderColor: copied ? 'var(--green)' : 'var(--border)',
      }}
    >
      <Icon name={copied ? 'check' : 'clipboard'} size={12} />
      {copied ? 'copied!' : 'copy'}
    </button>
  )
}
