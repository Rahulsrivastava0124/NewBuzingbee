/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#0E0F12", // near-black hero
        brand: { DEFAULT: "#E08A2A", dark: "#B96F18", tint: "#FDF3E7" },
        bg: "#F3F4F6",
        card: "#FFFFFF",
        muted: "#6B7280",
        faint: "#9CA3AF",
        hair: "#E7E9EC",
      },
      borderRadius: { xl2: "28px" },
    },
  },
  plugins: [],
};
