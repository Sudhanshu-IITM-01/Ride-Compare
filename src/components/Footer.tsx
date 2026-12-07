export function Footer() {
  return (
    <footer
      id="disclaimer"
      className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-page)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-8 lg:px-14">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 text-xs leading-relaxed text-[var(--text-secondary)] space-y-2">
          <p className="font-semibold text-[var(--text-primary)]">
            Fare estimation &amp; booking disclaimer
          </p>
          <p>
            All fares and pickup ETAs shown on RideCompare are{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              estimated fares
            </strong>{' '}
            calculated locally using an open deterministic formula. They are{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              not live pricing
            </strong>{' '}
            scraped from or provided by Uber, Ola, Rapido, Namma Yatri, inDrive,
            or BluSmart. Always confirm the final price and availability in each
            provider&apos;s own app before booking. RideCompare is an independent
            tool and is not affiliated with, endorsed by, or connected to any of
            these companies.
          </p>
          <p>
            Booking happens on the provider&apos;s own app — pickup and drop may
            need to be re-entered there, since we don&apos;t have access to
            their private booking APIs.
          </p>
        </div>
      </div>
    </footer>
  );
}
