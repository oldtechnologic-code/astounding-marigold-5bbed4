"use client";

const DEFAULT_QUERY = "12 Bd Mohammed V, Casablanca, Maroc";

export function GoogleMapEmbed({ query, className, height = 300 }: { query?: string; className?: string; height?: number }) {
  const address = query || process.env.NEXT_PUBLIC_ADDRESS || DEFAULT_QUERY;
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;

  return (
    <div className={className}>
      <div
        className="relative overflow-hidden rounded-xl border border-border bg-surface-muted"
        style={{ height }}
      >
        <iframe
          src={embedUrl}
          title="Google Maps — Ahmed Red Cars"
          className="h-full w-full grayscale-[0.2]"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          aria-label="Google Maps"
        />
      </div>
    </div>
  );
}
