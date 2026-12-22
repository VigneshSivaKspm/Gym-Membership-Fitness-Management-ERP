/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--border)',
        input: 'var(--border)',
        ring: 'var(--primary)',
        background: 'var(--bg-main)',
        foreground: 'var(--text-primary)',
        sidebar: 'var(--bg-sidebar)',
        card: {
          DEFAULT: 'var(--bg-card)',
          foreground: 'var(--text-primary)',
        },
        secondary: {
          DEFAULT: 'var(--bg-secondary)',
          foreground: 'var(--text-primary)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: 'var(--primary-text)',
        },
        teal: {
          accent: 'var(--secondary-teal)',
        },
        cyan: {
          accent: 'var(--accent-cyan)',
        },
        lime: {
          accent: '#C5F563',
          hover: '#AEE846',
          soft: '#EFF8DA',
        },
        muted: {
          DEFAULT: 'var(--bg-secondary)',
          foreground: 'var(--text-muted)',
        },
        status: {
          success: 'var(--status-success)',
          warning: 'var(--status-warning)',
          error: 'var(--status-error)',
          info: 'var(--status-info)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        heading: ['Barlow Semi Condensed', 'Inter', 'Noto Sans Tamil', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: '10px',
        btn: '7px',
        input: '7px',
      },
      spacing: {
        sidebar: '264px',
        'sidebar-collapsed': '72px',
        header: '64px',
      },
    },
  },
  plugins: [],
};
