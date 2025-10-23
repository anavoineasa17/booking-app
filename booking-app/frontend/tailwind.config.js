/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      boxShadow: {
        card: "0 10px 25px -10px rgba(0,0,0,0.35)",
      },
      backgroundImage: {
        "radial-dots":
          "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [
    // Optional but nice: line-clamp & forms
    require("@tailwindcss/line-clamp"),
    require("@tailwindcss/forms"),
  ],
};

