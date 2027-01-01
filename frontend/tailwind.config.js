/** Option 2 lavender design tokens from the reference image. */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        ink: '#24243A',
        muted: '#74748A',
        primary: '#7665BD',
        primaryDark: '#5F4FA8',
        secondary: '#A99BE0',
        lavender: '#E8E3F8',
        sidebar: '#F0EFF8',
        appbg: '#F8F7FC',
        line: '#E5E3ED',
        peach: '#F9E9DA',
        softblue: '#E3EBFA',
        warn: '#D99A36',
        danger: '#D95363',
        success: '#3E9B6B',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      borderRadius: { card: '16px' },
      boxShadow: {
        card: '0 1px 3px rgba(36,36,58,.06), 0 8px 24px rgba(118,101,189,.06)',
        pop: '0 12px 40px rgba(36,36,58,.14)',
      },
    },
  },
  plugins: [],
};
