export function PrecisionTickMeter({
  value,
  label = 'coverage',
}: {
  value: number
  label?: string
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  const filled = Math.round(clamped / 10)
  const highSignal = clamped >= 80

  return (
    <div
      className="inline-flex items-center gap-2.5"
      aria-label={`${clamped}% ${label}`}
    >
      <div className="flex items-center gap-[2.5px]" aria-hidden="true">
        {Array.from({ length: 10 }, (_, idx) => {
          const isFilled = idx < filled
          return (
            <span
              key={idx}
              className="h-3.5 w-[3px] rounded-[1px]"
              style={{
                backgroundColor: isFilled
                  ? highSignal
                    ? 'var(--lo-coral)'
                    : 'var(--lo-accent)'
                  : 'var(--lo-border-strong)',
              }}
            />
          )
        })}
      </div>
      <span className="font-mono text-[11px] tabular-nums text-[var(--lo-muted)]">
        {clamped}%
      </span>
    </div>
  )
}
