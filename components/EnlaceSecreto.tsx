// Solo se pinta cuando la puerta secreta está desbloqueada. Bloqueada, ni este HTML ni estos estilos llegan al móvil.
const ESTILO = `
.cabecera{position:relative}
.escondite{position:absolute;top:-.2rem;right:.1rem;width:2.4rem;height:2.4rem;display:grid;place-items:center;
  color:var(--oro-claro,#e8cf8a);text-decoration:none;font-size:.95rem;opacity:.28;border-radius:50%;
  animation:escondite-brillo 5.5s ease-in-out infinite;-webkit-tap-highlight-color:transparent}
.escondite:active{transform:scale(1.4);opacity:1}
@keyframes escondite-brillo{0%,82%,100%{opacity:.22;text-shadow:none;transform:scale(1)}
  88%{opacity:.95;text-shadow:0 0 10px currentColor,0 0 22px currentColor;transform:scale(1.25) rotate(20deg)}}
@media (prefers-reduced-motion:reduce){.escondite{animation:none;opacity:.4}}
`;

export function EnlaceSecreto() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: ESTILO }} />
      <a href="/secreta" className="escondite" aria-label="Algo brilla aquí">
        ✦
      </a>
    </>
  );
}
