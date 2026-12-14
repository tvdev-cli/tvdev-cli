'use client'

import { Icon } from '../Icon'
import { TvIcon } from '../TvIcon'
import { styles } from './styles'

export function Nav() {
  return (
    <nav
      className={styles.nav}
      style={{
        background: 'rgba(6,6,15,0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <a href="#" className={styles.brand}>
        <TvIcon />
        tvdev
      </a>

      <div className={styles.actions}>
        <a
          href="https://github.com/tvdev-cli/tvdev-cli"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.githubLink}
          style={{ color: 'var(--text-muted)', border: '1px solid transparent' }}
          onMouseEnter={e => {
            const el = e.currentTarget
            el.style.color = 'var(--text)'
            el.style.background = 'var(--indigo-dim)'
            el.style.borderColor = 'var(--border)'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget
            el.style.color = 'var(--text-muted)'
            el.style.background = 'transparent'
            el.style.borderColor = 'transparent'
          }}
        >
          <Icon name="github" />
          GitHub
        </a>
        <a
          href="https://www.npmjs.com/package/unified-tvdevelopment-cli"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.npmLink}
        >
          npm install
        </a>
      </div>
    </nav>
  )
}
