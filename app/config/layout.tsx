import { notFound } from "next/navigation";
import { EntrarAdmin } from "@/components/panel/EntrarAdmin";
import { esAdmin, panelDisponible } from "@/lib/admin";

export const dynamic = "force-dynamic";

export const metadata = { title: "Configuración · Calendario" };

export default async function LayoutConfig({ children }: { children: React.ReactNode }) {
  if (!panelDisponible()) notFound();
  return <div className="panel">{(await esAdmin()) ? children : <EntrarAdmin />}</div>;
}
