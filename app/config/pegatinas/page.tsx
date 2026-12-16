import { Pegatinas } from "@/components/Extras";
import { BASE_PANEL } from "@/lib/nombres";
import { soloAdmin } from "@/lib/admin";
import { leerExtrasPanel } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function PegatinasPanel() {
  await soloAdmin();
  return <Pegatinas extras={await leerExtrasPanel()} base={BASE_PANEL} />;
}
