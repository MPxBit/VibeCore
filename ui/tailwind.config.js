/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Dark theme (GitHub-inspired)
        dark: {
          bg: {
            primary: '#0d1117',
            secondary: '#161b22',
            tertiary: '#21262d'
          },
          surface: '#161b22',
          'surface-hover': '#21262d',
          border: '#30363d',
          text: {
            primary: '#f0f6fc',
            secondary: '#8b949e',
            muted: '#6e7681'
          }
        },
        // Light theme
        light: {
          bg: {
            primary: '#ffffff',
            secondary: '#f6f8fa',
            tertiary: '#f1f5f9'
          },
          surface: '#ffffff',
          'surface-hover': '#f6f8fa',
          border: '#d0d7de',
          text: {
            primary: '#1f2328',
            secondary: '#656d76',
            muted: '#8c959f'
          }
        },
        // Accent colors - Primary: red/orange, Secondary: blue/green/yellow for status
        accent: {
          // Primary brand color
          red: {
            DEFAULT: '#ef4444',
            dark: '#dc2626',
            light: '#f87171'
          },
          // Secondary brand color
          orange: {
            DEFAULT: '#f97316',
            dark: '#ea580c',
            light: '#fb923c'
          },
          // Status colors
          green: {
            DEFAULT: '#22c55e',
            dark: '#16a34a',
            light: '#4ade80'
          },
          blue: {
            DEFAULT: '#3b82f6',
            dark: '#2563eb',
            light: '#60a5fa'
          },
          yellow: {
            DEFAULT: '#eab308',
            dark: '#ca8a04',
            light: '#facc15'
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace']
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'slide-up': 'slideUp 0.2s ease-out'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      }
    }
  },
  plugins: []
};
