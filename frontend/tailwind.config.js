/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Space Grotesk', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Catppuccin Mocha
        peach: {
          DEFAULT: '#fab387',
          light: '#f5c2a7',
          dark: '#ef9a70',
        },
        lavender: {
          DEFAULT: '#b4befe',
        },
        green: {
          DEFAULT: '#a6e3a1',
        },
        yellow: {
          DEFAULT: '#f9e2af',
        },
        red: {
          DEFAULT: '#f38ba8',
        },
        sky: {
          DEFAULT: '#89dceb',
        },
        surface: {
          DEFAULT: '#313244',
          elevated: '#45475a',
        },
        border: {
          subtle: 'rgba(205, 214, 244, 0.06)',
          DEFAULT: 'rgba(205, 214, 244, 0.1)',
          strong: 'rgba(205, 214, 244, 0.16)',
        },
        text: {
          primary: '#cdd6f4',
          secondary: '#a6adc8',
          muted: '#6c7086',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'fade-in-up': 'fadeInUp 0.4s ease-out forwards',
        'slide-down': 'slideDown 0.25s ease-out forwards',
        'scale-in': 'scaleIn 0.25s ease-out forwards',
        'shimmer': 'shimmer 2s linear infinite',
        'spin': 'spin 1s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
