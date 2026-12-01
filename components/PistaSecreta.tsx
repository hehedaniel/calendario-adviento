// Pista de la puerta secreta. Solo la pinta el servidor cuando está desbloqueada y en la puerta elegida.
const ESTILO = `
.pista-secreta{margin:1.6rem auto .4rem;max-width:30rem;text-align:center;font-style:italic;opacity:.8;
  color:var(--oro-claro,#e8cf8a);animation:pista-aparece 2.5s ease 1s both}
.pista-secreta span{display:inline-block;margin:0 .35rem;animation:pista-brillo 3s ease-in-out infinite}
@keyframes pista-aparece{from{opacity:0;transform:translateY(6px)}to{opacity:.8;transform:none}}
@keyframes pista-brillo{50%{text-shadow:0 0 10px currentColor}}
`;

export function PistaSecreta({ texto }: { texto: string }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: ESTILO }} />
      <p className="pista-secreta">
        <span aria-hidden>✦</span>
        {texto}
        <span aria-hidden>✦</span>
      </p>
    </>
  );
}
