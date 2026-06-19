import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Target, Trophy, Activity, Plus, Crosshair } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/bounties", label: "Bounties", icon: Target },
    { href: "/earn", label: "Earn", icon: Crosshair },
    { href: "/stats", label: "Stats", icon: Trophy },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center px-4 md:px-8">
          <div className="flex items-center gap-2 mr-8">
            <div className="w-8 h-8 bg-primary text-primary-foreground flex items-center justify-center font-bold text-xl uppercase rounded-sm skew-x-[-10deg]">
              B
            </div>
            <span className="font-bold text-lg hidden sm:inline-block tracking-tight text-foreground uppercase">Bounties</span>
          </div>

          <nav className="flex items-center space-x-6 text-sm font-medium">
            {navItems.map((item) => (
              <Link 
                key={item.href} 
                href={item.href}
                className={`transition-colors hover:text-foreground/80 flex items-center gap-2 ${location === item.href ? "text-foreground" : "text-foreground/60"}`}
              >
                <item.icon className="h-4 w-4" />
                <span className="hidden sm:inline-block">{item.label}</span>
              </Link>
            ))}
          </nav>
          
          <div className="ml-auto flex items-center space-x-4">
            <Link href="/bounties/new">
              <Button size="sm" className="font-bold rounded-sm h-8 px-4 skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all">
                <div className="skew-x-[10deg] flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  <span>Post Bounty</span>
                </div>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full relative">
        {/* Subtle grid background */}
        <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        {children}
      </main>
    </div>
  );
}
