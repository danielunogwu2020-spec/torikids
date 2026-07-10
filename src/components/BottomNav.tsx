import { Link, useRouterState } from "@tanstack/react-router";
import { Home, BookOpen, Sparkles, Users } from "lucide-react";

interface NavItem {
  to: "/home" | "/library" | "/create" | "/family";
  label: string;
  icon: typeof Home;
  primary?: boolean;
}
const items: NavItem[] = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/library", label: "Library", icon: BookOpen },
  { to: "/create", label: "Create", icon: Sparkles, primary: true },
  { to: "/family", label: "Family", icon: Users },
];

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-[oklch(0.14_0.045_150_/_0.88)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-2xl items-center justify-around px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {items.map(({ to, label, icon: Icon, primary }) => {
          const active = pathname === to || pathname.startsWith(to + "/");
          if (primary) {
            return (
              <Link
                key={to}
                to={to}
                className="-mt-8 flex h-16 w-16 items-center justify-center rounded-full text-primary-foreground transition-transform hover:scale-105"
                style={{ background: "var(--gradient-lantern)", boxShadow: "var(--shadow-lantern)" }}
                aria-label={label}
              >
                <Icon className="h-7 w-7" strokeWidth={2.2} />
              </Link>
            );
          }
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 text-xs transition-colors ${
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              <span className="font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
