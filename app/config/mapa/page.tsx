import { MapaRecuerdos } from "@/components/Extras";
import { BASE_PANEL } from "@/lib/nombres";
import { soloAdmin } from "@/lib/admin";
import { leerExtrasPanel } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function MapaPanel() {
  await soloAdmin();
  return <MapaRecuerdos extras={await leerExtrasPanel()} base={BASE_PANEL} />;
}
