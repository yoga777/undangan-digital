import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        script: ["var(--font-greatvibes)", "cursive"],
      },
      colors: {
        cream: "#FAF7F2",
        ink: "#2B2622",
        gold: "#B08D57",
        sage: "#7D8C74",
      },
    },
  },
  plugins: [],
};
export default config;
