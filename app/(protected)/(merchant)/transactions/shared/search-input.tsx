'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchInput({ value, onChange, placeholder = 'Search...' }: SearchInputProps) {
  return (
    <div className="relative my-1.5 w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-9 w-full rounded-lg border-slate-200 bg-white pl-9 pr-9 text-sm shadow-none',
          'focus-visible:border-sky-300 focus-visible:ring-sky-200/60',
          value && 'border-sky-200 bg-sky-50/40'
        )}
      />
      {value.length > 0 && (
        <Button
          mode="icon"
          variant="ghost"
          className="absolute right-1.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-md"
          onClick={() => onChange('')}
        >
          <X className="size-3.5 text-slate-400" />
        </Button>
      )}
    </div>
  );
}
