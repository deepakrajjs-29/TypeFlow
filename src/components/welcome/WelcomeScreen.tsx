import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { AvatarGuide } from '../common/AvatarGuide';

interface WelcomeScreenProps {
  initialName?: string;
  onStart: (name: string) => void;
}

export function WelcomeScreen({ initialName = '', onStart }: WelcomeScreenProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to continue.');
      return;
    }
    if (trimmed.length > 50) {
      setError('Please enter a name with 50 characters or fewer.');
      return;
    }
    setError(null);
    onStart(trimmed);
  };

  return (
    <section
      aria-labelledby="welcome-heading"
      className="mx-auto flex w-full max-w-4xl flex-col items-center py-6 sm:py-10"
    >
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="flex justify-center md:col-span-5">
            <AvatarGuide
              size="large"
              message="Hi! I'm Deepak. Welcome! Enter your name to get started."
            />
          </div>

          <div className="md:col-span-7">
            <div className="space-y-2 text-center md:text-left">
              <h1
                id="welcome-heading"
                className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              >
                Welcome to TypeFlow
              </h1>
              <p className="text-base text-slate-600 sm:text-lg">
                Discover your typing speed and improve your accuracy.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="visitor-name-input"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Your Name
            </label>
            <input
              id="visitor-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your name"
              autoComplete="name"
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'name-error' : undefined}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none"
            />
            {error && (
              <p
                id="name-error"
                role="alert"
                className="mt-2 text-sm font-medium text-red-600"
              >
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-700 active:bg-blue-800 sm:w-auto"
          >
            <span>Get Started</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
          </div>
        </div>
      </div>
    </section>
  );
}
