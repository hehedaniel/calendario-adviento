/** Convierte un enlace de Spotify o YouTube en su URL para incrustar. */
export function urlIncrustada(url: string): { src: string; tipo: "spotify" | "youtube" } | null {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("spotify.com")) {
      const m = u.pathname.match(/\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
      if (m) return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, tipo: "spotify" };
    }
    if (u.hostname === "youtu.be") {
      return { src: `https://www.youtube.com/embed/${u.pathname.slice(1)}?rel=0&playsinline=1`, tipo: "youtube" };
    }
    if (u.hostname.endsWith("youtube.com")) {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed)\/([\w-]+)/)?.[1];
      if (id) return { src: `https://www.youtube.com/embed/${id}?rel=0&playsinline=1`, tipo: "youtube" };
    }
  } catch {}
  return null;
}
