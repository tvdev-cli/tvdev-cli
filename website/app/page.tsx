import { CTA } from '@/components/CTA'
import { Features } from '@/components/Features'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { InstallHero } from '@/components/InstallHero'
import { Nav } from '@/components/Nav'
import { PlatformTabs } from '@/components/PlatformTabs'
import { Stats } from '@/components/Stats'

export default function Home() {
  return (
    <main>
      <Nav />
      <InstallHero />
      <Stats />
      <Hero />
      <PlatformTabs />
      <Features />
      <CTA />
      <Footer />
    </main>
  )
}
