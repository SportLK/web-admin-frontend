'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { setTheme, useTheme } from '@/lib/theme';

export function ThemeToggle() {
  const theme = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="w-9 h-9 rounded-full border border-line bg-surface hover:bg-subtle flex items-center justify-center text-ink-soft transition-colors"
      title={`Switch to ${next} mode`}
      aria-label={`Switch to ${next} mode`}
    >
      <Icon className="w-4 h-4" strokeWidth={1.8} />
    </button>
  );
}
