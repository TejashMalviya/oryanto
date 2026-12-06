/** @type {import('tailwindcss').Config} */
export default {
    content: ["./src/**/*.{jsx,tsx}", "./*.html"],
    theme: {
        extend: {
            colors: {
                dark: "#0D1017",
                darkHover: "#171C26",
                light: "#f5f5f5",
                primary: "#22C55E",
                danger: "#ef4444",
                arena: "#FF6B35",
                arenaGold: "#FFD700",
                arenaSilver: "#C0C0C0",
                arenaBronze: "#CD7F32",
            },
            fontFamily: {
                poppins: ["Poppins", "sans-serif"],
            },
            animation: {
                "up-down": "up-down 2s ease-in-out infinite alternate",
                "countdown-pop": "countdown-pop 1s ease-in-out infinite",
                "pulse-red": "pulse-red 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                "fade-in": "fade-in 0.5s ease-out forwards",
            },
            keyframes: {
                "countdown-pop": {
                    "0%": { transform: "scale(0.5)", opacity: "0" },
                    "50%": { transform: "scale(1.2)", opacity: "1" },
                    "100%": { transform: "scale(1)", opacity: "0" }
                },
                "pulse-red": {
                    "0%, 100%": { opacity: "1" },
                    "50%": { opacity: ".5", color: "#ef4444" }
                },
                "fade-in": {
                    "0%": { opacity: "0", transform: "translateY(10px)" },
                    "100%": { opacity: "1", transform: "translateY(0)" }
                }
            }
        },
    },
    plugins: [],
}
