import { MapaRecuerdos } from "@/components/Extras";
import { BASE_DEMO } from "@/lib/demo";
import { leerExtras } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function MapaDemo() {
  return <MapaRecuerdos extras={await leerExtras(true)} base={BASE_DEMO} />;
}
