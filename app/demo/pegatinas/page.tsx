import { Pegatinas } from "@/components/Extras";
import { BASE_DEMO } from "@/lib/demo";
import { leerExtras } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function PegatinasDemo() {
  return <Pegatinas extras={await leerExtras(true)} base={BASE_DEMO} />;
}
