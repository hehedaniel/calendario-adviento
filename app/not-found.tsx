import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="pagina-cerrada">
      <h1>Aquí no hay nada</h1>
      <Link href="/" className="boton-volver">
        ← Volver al calendario
      </Link>
    </main>
  );
}
