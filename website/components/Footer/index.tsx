import { TvIcon } from '../TvIcon'
import { styles } from './styles'

const links = [
  { label: 'GitHub', href: 'https://github.com/tvdev-cli/tvdev-cli' },
  { label: 'npm', href: 'https://www.npmjs.com/package/unified-tvdevelopment-cli' },
  { label: 'Issues', href: 'https://github.com/tvdev-cli/tvdev-cli/issues' },
  { label: 'Changelog', href: 'https://github.com/tvdev-cli/tvdev-cli/releases' },
]

export function Footer() {
  return (
    <footer className={styles.footer} style={{ borderTop: '1px solid var(--border)' }}>
      <div className={styles.content}>
        <div className={styles.brandGroup}>
          <a href="#" className={styles.brand} style={{ color: 'var(--text)' }}>
            <TvIcon size={22} />
            tvdev
          </a>
          <span className={styles.copyright} style={{ color: 'var(--text-dim)' }}>
            MIT License · © 2025 Fernando Haeser
          </span>
        </div>
        <div className={styles.links}>
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
              style={{ color: 'var(--text-dim)' }}
            >
              {label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
