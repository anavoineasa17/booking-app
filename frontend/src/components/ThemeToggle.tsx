import { useEffect, useState } from "react";

function getPreferred(): "light" | "dark" {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(getPreferred());

  useEffect(() => {
    const cls = "dark";
    const root = document.documentElement; // <html>
    if (theme === "dark") root.classList.add(cls);
    else root.classList.remove(cls);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <button
      className="btn"
      title="Toggle theme"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}
