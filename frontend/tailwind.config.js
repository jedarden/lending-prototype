/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Custom colors for portfolio visualization
        'loan-a': '#22c55e',  // Green - Low risk
        'loan-b': '#84cc16',  // Lime
        'loan-c': '#eab308',  // Yellow
        'loan-d': '#f97316',  // Orange
        'loan-e': '#ef4444',  // Red
        'loan-f': '#dc2626',  // Dark red
        'loan-g': '#991b1b',  // Very dark red - High risk
      },
    },
  },
  plugins: [],
}
