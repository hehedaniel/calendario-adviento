import { Cartera } from "@/components/Extras";
import { BASE_DEMO } from "@/lib/demo";
import { leerExtras } from "@/lib/extras";

export const dynamic = "force-dynamic";

export default async function CarteraDemo() {
  return <Cartera extras={await leerExtras(true)} canjes={{}} base={BASE_DEMO} />;
}
