import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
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
        cream: "#F7F9FC",
        ink: "#2B2622",
        gold: "#2563EB",
        sage: "#7D8C74",
      },
    },
  },
  plugins: [],
};
export default config;
