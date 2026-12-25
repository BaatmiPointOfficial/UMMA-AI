/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#0A0C0F',
        surface: {
          DEFAULT: '#101318',
          elevated: '#151921',
          hover: '#1B202A',
          active: '#1F2632',
        },
        line: {
          DEFAULT: '#222731',
          strong: '#2F3644',
        },
        accent: {
          DEFAULT: '#10B981',
          soft: '#14B8A6',
          hover: '#059669',
          muted: 'rgba(16, 185, 129, 0.12)',
        },
      },
      keyframes: {
        'voice-pulse': {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.45' },
          '50%': { transform: 'scale(1.18)', opacity: '0.15' },
        },
        'voice-pulse-slow': {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.28' },
          '50%': { transform: 'scale(1.32)', opacity: '0.06' },
        },
        'wave-bar': {
          '0%, 100%': { height: '20%' },
          '50%': { height: '100%' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'voice-pulse': 'voice-pulse 1.8s ease-in-out infinite',
        'voice-pulse-slow': 'voice-pulse-slow 2.4s ease-in-out infinite',
        'wave-bar': 'wave-bar 0.9s ease-in-out infinite',
        'fade-in': 'fade-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
