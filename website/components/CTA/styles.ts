export const styles = {
  section: 'relative px-6 md:px-16 py-24 text-center overflow-hidden',
  background: 'absolute inset-0 pointer-events-none',
  heading: 'text-4xl md:text-5xl font-extrabold tracking-tight mb-4',
  description: 'mb-10',
  commands: 'flex flex-col items-center gap-3 max-w-lg mx-auto mb-6',
  actions: 'flex gap-3 justify-center flex-wrap mt-4',
  primaryLink: 'btn-fill no-underline',
  secondaryLink: 'btn-ghost no-underline',
  command: 'flex items-center justify-between gap-4 w-full px-4 py-3 rounded-xl font-mono text-sm',
  commandText: 'flex-1 text-left',
  copyButton: 'text-xs px-2 py-1 rounded-md border transition-all duration-150 cursor-pointer bg-transparent font-sans',
} as const
