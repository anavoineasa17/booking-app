import { NavLink, Link } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";

const navItems = [
  { to: "/venues",  label: "Venues" },
  { to: "/rooms",   label: "Rooms" },
  { to: "/events",  label: "Events" },
  { to: "/bookings",label: "Bookings" },
  { to: "/tags",    label: "Tags" },
  { to: "/images",  label: "Images" },
  { to: "/users",   label: "Users" },
];

function Item({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `px-2 py-1 rounded-md transition-colors whitespace-nowrap
         ${isActive
           ? "text-white bg-white/10 dark:text-white"
           : "text-neutral-300 hover:text-white"}`
      }
    >
      {label}
    </NavLink>
  );
}

export default function Topbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/70 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/60">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-fuchsia-500 to-indigo-500" />
          <span className="font-semibold tracking-tight text-white">VenueBook</span>
        </Link>

        {/* Scrollable nav so long lists don’t wrap poorly */}
        <nav
          className="ml-4 flex-1 overflow-x-auto no-scrollbar"
          aria-label="Primary"
        >
          <div className="flex items-center gap-4">
            {navItems.map((n) => (
              <Item key={n.to} to={n.to} label={n.label} />
            ))}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
