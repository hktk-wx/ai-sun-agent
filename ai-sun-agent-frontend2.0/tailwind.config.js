/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--c-surface-2) / <alpha-value>)',
        'surface-3': 'rgb(var(--c-surface-3) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          soft: 'rgb(var(--c-ink-soft) / <alpha-value>)',
          muted: 'rgb(var(--c-muted) / <alpha-value>)',
          faint: 'rgb(var(--c-faint) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--c-accent-1) / <alpha-value>)',
          deep: 'rgb(var(--c-accent-2) / <alpha-value>)',
        },
        'cta-from': 'rgb(var(--c-cta-from) / <alpha-value>)',
        'cta-to': 'rgb(var(--c-cta-to) / <alpha-value>)',
        'cta-ink': 'rgb(var(--c-cta-ink) / <alpha-value>)',
        warm: {
          DEFAULT: 'rgb(var(--c-warm-1) / <alpha-value>)',
          deep: 'rgb(var(--c-warm-2) / <alpha-value>)',
        },
        cool: {
          DEFAULT: 'rgb(var(--c-cool-1) / <alpha-value>)',
          deep: 'rgb(var(--c-cool-2) / <alpha-value>)',
        },
        sun: 'rgb(var(--c-sun) / <alpha-value>)',
        coral: 'rgb(var(--c-coral) / <alpha-value>)',
        mint: 'rgb(var(--c-mint) / <alpha-value>)',
        sky: 'rgb(var(--c-sky) / <alpha-value>)',
        success: 'rgb(var(--c-green) / <alpha-value>)',
        danger: 'rgb(var(--c-red) / <alpha-value>)',
        info: 'rgb(var(--c-cyan) / <alpha-value>)',
      },
      borderColor: {
        line: 'rgb(var(--c-ink) / 0.09)',
        'line-strong': 'rgb(var(--c-ink) / 0.17)',
      },
      fontFamily: {
        ui: ['Sora', 'HarmonyOS Sans SC', 'PingFang SC', 'Microsoft YaHei UI', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
        body: ['Noto Sans SC', 'HarmonyOS Sans SC', 'PingFang SC', 'Microsoft YaHei UI', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      borderRadius: {
        card: '1.25rem',
      },
      boxShadow: {
        soft: '0 12px 40px -24px rgb(20 53 43 / 0.28)',
        float: '0 24px 70px -30px rgb(20 53 43 / 0.32), 0 2px 8px rgb(20 53 43 / 0.04)',
        pill: '0 8px 20px -10px rgb(180 83 9 / 0.45)',
      },
      transitionTimingFunction: {
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
