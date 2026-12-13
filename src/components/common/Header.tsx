import { BarChart3, Keyboard, LogOut } from 'lucide-react';
import type { TextScale } from '../../types';

interface HeaderProps {
  userName: string;
  isAuthenticated: boolean;
  onLogout: () => void;
  onOpenHistory: () => void;
  textScale: TextScale;
  onTextScaleChange: (scale: TextScale) => void;
}

const SCALE_OPTIONS: { value: TextScale; label: string; ariaLabel: string }[] = [
  { value: 'normal', label: 'A', ariaLabel: 'Normal text size' },
  { value: 'large', label: 'A+', ariaLabel: 'Large text size' },
  { value: 'xlarge', label: 'A++', ariaLabel: 'Extra large text size' },
];

export function Header({
  userName,
  isAuthenticated,
  onLogout,
  onOpenHistory,
  textScale,
  onTextScaleChange,
}: HeaderProps) {
  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 border border-blue-100"
            aria-hidden="true"
          >
            <Keyboard className="h-5 w-5" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            TypeFlow
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {isAuthenticated && userName && (
            <span
              className="hidden text-sm font-medium text-slate-600 sm:inline-block"
              data-testid="header-username"
            >
              {userName}
            </span>
          )}

          <div
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Text size"
          >
            {SCALE_OPTIONS.map((option) => {
              const active = textScale === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onTextScaleChange(option.value)}
                  aria-label={option.ariaLabel}
                  aria-pressed={active}
                  className={`min-h-[34px] min-w-[36px] rounded-md px-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-blue-600 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onOpenHistory}
              aria-label="History and Analytics"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <BarChart3 className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
            </button>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Log out"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
