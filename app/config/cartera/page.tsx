import { Cartera } from "@/components/Extras";
import { BASE_PANEL } from "@/lib/nombres";
import { soloAdmin } from "@/lib/admin";
import { listarCanjes } from "@/lib/canjes";
import { leerExtrasPanel } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function CarteraPanel() {
  await soloAdmin();
  const [extras, canjes] = await Promise.all([leerExtrasPanel(), listarCanjes().catch(() => ({}))]);
  return <Cartera extras={extras} canjes={canjes} base={BASE_PANEL} />;
}
