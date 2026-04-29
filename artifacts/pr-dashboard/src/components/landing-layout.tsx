import { Link } from "wouter";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="h-20 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container h-full mx-auto px-4 md:px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary">
            <BarChart3 className="w-6 h-6" />
            <span>Reputation Center</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Sign In
            </Link>
            <Link href="/sign-up">
              <Button>Get Access</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="py-12 border-t border-border bg-card">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-bold text-lg text-primary">
              <BarChart3 className="w-5 h-5" />
              <span>Reputation Center</span>
            </div>
            <p className="text-sm text-muted-foreground">
              A client portal by <span className="font-semibold text-foreground">Blue Bridge PR</span> &mdash; © {new Date().getFullYear()} All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
