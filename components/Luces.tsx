// Guirnalda de bombillas que parpadean sobre el calendario.
export function Luces({ n = 14 }: { n?: number }) {
  return (
    <div className="luces" aria-hidden>
      <svg className="luces-cable" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d="M0 2 Q 12.5 9 25 2 T 50 2 T 75 2 T 100 2" fill="none" />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) / n;
        // misma curva que el cable, aproximada
        const y = 2 + 7 * Math.abs(Math.sin(x * Math.PI * 4)) * 0.5;
        return (
          <span
            key={i}
            className={`bombilla b${i % 4}`}
            style={{ left: `${(x * 100).toFixed(2)}%`, top: `${(y * 10).toFixed(2)}%`, animationDelay: `${((i * 0.37) % 2).toFixed(2)}s` }}
          />
        );
      })}
    </div>
  );
}
