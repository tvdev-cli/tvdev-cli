import { styles } from './styles'

export function Hero() {
  return (
    <section className={styles.section} style={{ borderTop: '1px solid var(--border)' }}>
      <div
        className={styles.badge}
        style={{
          color: 'var(--indigo-light)',
          background: 'var(--indigo-dim)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <span className={styles.dot} />
        Open Source &nbsp;·&nbsp; MIT License
      </div>

      <h2 className={styles.heading} style={{ maxWidth: '18ch', letterSpacing: '-0.03em' }}>
        One CLI for{' '}
        <span
          style={{
            background: 'linear-gradient(135deg, #818cf8 0%, #6366f1 40%, #a78bfa 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          all Smart TV
        </span>{' '}
        platforms
      </h2>

      <p className={styles.description} style={{ color: 'var(--text-muted)', maxWidth: '52ch' }}>
        Build, deploy, package, and debug webOS, Tizen, Fire TV, and Android TV apps from a single
        terminal interface — no more switching between four different toolchains.
      </p>
    </section>
  )
}
