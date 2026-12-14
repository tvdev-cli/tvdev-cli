import { styles } from './styles'

const stats = [
  { num: '4', label: 'TV Platforms' },
  { num: '1', label: 'Unified TUI' },
  { num: '0', label: 'Config Files Needed' },
  { num: 'MIT', label: 'Open Source' },
]

export function Stats() {
  return (
    <div
      className={styles.section}
      style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--card)' }}
    >
      <div className={styles.content}>
        {stats.map(({ num, label }) => (
          <div key={label} className={styles.item}>
            <div
              className={styles.value}
              style={{
                background: 'linear-gradient(135deg, #818cf8, #6366f1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              {num}
            </div>
            <div className={styles.label} style={{ color: 'var(--text-muted)' }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
