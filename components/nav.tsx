'use client';

import Link from 'next/link';
import { Stethoscope, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LandingNav() {
  return (
    <div className="sticky top-0 z-40 border-b border-border/60 bg-background/60 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-emerald-950">
            <Stethoscope className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight">Deploy Doctor</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
          <Link href="/#how" className="hover:text-foreground">How it works</Link>
          <Link href="/#features" className="hover:text-foreground">Features</Link>
          <Link href="/analytics" className="hover:text-foreground">Analytics</Link>
          <Link href="/connect" className="hover:text-foreground">Connect</Link>
        </nav>
        <Button asChild size="sm">
          <Link href="/dashboard">Launch Dashboard <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Button>
      </div>
    </div>
  );
}
