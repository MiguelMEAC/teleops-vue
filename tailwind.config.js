/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#f4f6f9',
        surface: '#ffffff',
        'surface-dim': '#cfdaf1',
        'primary-op': '#0b132b',
        'primary-hover': '#1b284f',
        'brand-orange': '#ff5e14',
        'brand-orange-hover': '#e04e0c',
        'brand-orange-bg': '#fff5ef',
        'brand-orange-border': '#ffd5c2',
        'brand-cyan': '#00a8e8',
        'border-default': '#e2e8f0',
        brand: {
          navy: '#0B132B',
          navyHover: '#1B284F',
          navyDeep: '#070D1E',
          orange: '#FF5E14',
          orangeHover: '#E04E0C',
          orangeSoft: '#FFF5EF',
          orangeBorder: '#FFD5C2',
          orangeText: '#9F3600',
          cyan: '#00A8E8',
          cyanSoft: '#F0FAFF',
          cyanBorder: '#B8E8FC',
          canvas: '#F4F6F9',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          borderStrong: '#CBD5E1',
          emerald: '#10B981',
          emeraldHover: '#059669',
          emeraldSoft: '#ECFDF5',
          emeraldBorder: '#A7F3D0',
          emeraldText: '#065F46',
          textPrimary: '#111C2C',
          textSecondary: '#45464D',
          textMuted: '#76767E',
        },
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        '2xs': '0 1px 1px 0 rgb(0 0 0 / 0.04)',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      zIndex: {
        'modal-backdrop': '9400',
        'modal': '9500',
        'modal-top': '9950',
      }
    },
  },
  plugins: [],
}
