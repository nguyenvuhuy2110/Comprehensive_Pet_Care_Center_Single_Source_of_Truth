import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#FFFBF5',
          apricot: '#FFF4E6',
          border: '#F3E5D8',
        },
        cocoa: {
          DEFAULT: '#4A3728',
          latte: '#8C7362',
          sand: '#B59E8D',
        },
        peach: {
          DEFAULT: '#FF8A7A',
          hover: '#F26B5B',
          soft: '#FFEAE5',
        },
        mint: {
          DEFAULT: '#5EC2B7',
          dark: '#3BA398',
          soft: '#E4F7F4',
        },
        biscuit: {
          DEFAULT: '#FFC857',
          dark: '#E0A224',
          soft: '#FFF5D6',
        },
        lavender: {
          DEFAULT: '#B892FF',
          soft: '#F3ECFF',
        },
        berry: {
          DEFAULT: '#FF5C6C',
          soft: '#FFE5E8',
        },
      },
      borderRadius: {
        chubby: '24px',
        hero: '32px',
      },
      boxShadow: {
        warm: '0 10px 28px -6px rgba(74, 55, 40, 0.07)',
        peach: '0 8px 20px -4px rgba(255, 138, 122, 0.35)',
      },
      fontFamily: {
        heading: ['var(--font-nunito)', 'sans-serif'],
        body: ['var(--font-jakarta)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
