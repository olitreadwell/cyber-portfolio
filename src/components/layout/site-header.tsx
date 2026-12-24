import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/theme-toggle';

/**
 * App header: skip link plus the theme switcher, sticky on every page.
 *
 * @returns The site header
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-neutral-50/90 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/90">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-neutral-900 focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-2">
        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <Link href="/workbench" className="hover:underline">
            Workbench
          </Link>
          <Link href="/verifier" className="hover:underline">
            Verifier
          </Link>
          <Link href="/mappings" className="hover:underline">
            Mappings
          </Link>
          <Link href="/compare" className="hover:underline">
            Compare
          </Link>
          <Link href="/threat-model" className="hover:underline">
            Threat model
          </Link>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
