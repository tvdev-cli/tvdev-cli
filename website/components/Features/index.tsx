import { Icon, type IconName } from '../Icon'
import { styles } from './styles'

const features: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'terminal',
    title: 'Interactive TUI',
    body: 'Full-screen terminal interface built with Ink + React. Navigate with keyboard, switch platforms with p, stream logs in real-time.',
  },
  {
    icon: 'package',
    title: 'One-command deploy',
    body: 'Press d to package and deploy. tvdev picks the right tool — ares-package, sdb, adb — based on the active platform.',
  },
  {
    icon: 'refresh',
    title: 'Platform switching',
    body: 'Hit p to cycle between webOS, Tizen, Fire TV, and Android TV without leaving the TUI.',
  },
  {
    icon: 'plug',
    title: 'SDK management',
    body: 'Auto-detects installed SDKs. Missing one? Press i for guided installation instructions per platform.',
  },
  {
    icon: 'radio',
    title: 'Live log streaming',
    body: 'Tail device logs from within the TUI. Works across all platforms using the native log tool — no manual adb logcat juggling.',
  },
  {
    icon: 'shield',
    title: 'Zero config required',
    body: 'No config files to write. tvdev discovers your devices and SDKs automatically. Just run tvdev.',
  },
]

export function Features() {
  return (
    <section className={styles.section}>
      <p className={styles.sectionLabel}>Why tvdev</p>
      <h2 className={styles.heading} style={{ letterSpacing: '-0.03em' }}>
        Everything you need, nothing you don&apos;t
      </h2>
      <p className={styles.description} style={{ color: 'var(--text-muted)', maxWidth: '52ch', margin: '0 auto 3rem' }}>
        Replace ares-cli, sdb, adb, and tizen-studio&apos;s CLI with a single interactive TUI that speaks all four languages.
      </p>

      <div className={styles.grid}>
        {features.map(({ icon, title, body }) => (
          <div
            key={title}
            className={styles.card}
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <div
              className={styles.iconBox}
              style={{ background: 'var(--indigo-dim)', border: '1px solid var(--border-strong)' }}
            >
              <Icon name={icon} size={20} />
            </div>
            <h3 className={styles.title} style={{ letterSpacing: '-0.02em' }}>{title}</h3>
            <p className={styles.body} style={{ color: 'var(--text-muted)' }}>{body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
