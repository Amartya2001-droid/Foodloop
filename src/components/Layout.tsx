import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import clsx from "clsx";
import { useStore } from "@/data/store";
import { asset } from "@/lib/asset";
import AssistantChat from "./AssistantChat";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { to: "/food", label: "Find food" },
  { to: "/post", label: "Post food" },
  { to: "/pickups", label: "Pickups" },
  { to: "/monitor", label: "Monitor" },
  { to: "/impact", label: "Impact" },
  { to: "/organizations", label: "Organizations" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { resetDemo } = useStore();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    clsx(
      "rounded-lg px-3 py-2 text-sm font-medium transition",
      isActive
        ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"
        : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white",
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/85 backdrop-blur dark:border-stone-800 dark:bg-stone-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <img src={asset("images/logo.jpg")} alt="" className="h-9 w-9 rounded-lg object-cover" />
            <span className="text-lg font-extrabold tracking-tight">
              Food<span className="text-brand-600">Loop</span>
            </span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button
              type="button"
              className="btn-ghost px-2 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav aria-label="Mobile" className="border-t border-stone-200 px-4 py-3 lg:hidden dark:border-stone-800">
            <div className="grid gap-1">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} className={linkClass} onClick={() => setOpen(false)}>
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-stone-200 py-8 text-sm text-stone-500 dark:border-stone-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>FoodLoop · Rescue surplus food, feed your neighbours.</p>
          <p>
            Demo data is fictional and stored only in this browser.{" "}
            <button
              type="button"
              className="font-medium text-brand-700 underline hover:text-brand-800 dark:text-brand-300"
              onClick={() => {
                if (window.confirm("Reset FoodLoop to the original demo data? Your changes in this browser will be lost.")) resetDemo();
              }}
            >
              Reset demo data
            </button>
          </p>
        </div>
      </footer>
      <AssistantChat />
    </div>
  );
}
