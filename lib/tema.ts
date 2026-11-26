import { TEMAS } from "./tipos";

/** Dónde se guarda el tema elegido en este móvil. La demo usa su propia clave. */
export const claveTema = (base = "") => (base ? `tema${base.replace(/\//g, "-")}` : "tema");

/**
 * Se ejecuta en <head> antes de pintar nada, para que no se vea un parpadeo del tema por defecto.
 * No toca el panel /config, que siempre enseña el tema guardado en los ajustes.
 */
export const SCRIPT_TEMA = `(function(){try{var p=location.pathname;if(p.indexOf("/config")===0)return;var k=p.indexOf("/demo")===0?"${claveTema("/demo")}":"${claveTema()}";var t=localStorage.getItem(k);if(${JSON.stringify(TEMAS)}.indexOf(t)>=0)document.documentElement.dataset.tema=t}catch(e){}})()`;
