import { DemoDeveloperConsole } from "@/components/store/demo-developer-console";
import { TransparencyPanel } from "@/components/store/transparency-panel";
import { demoEnabled } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default function DeveloperConsolePage() {
  return (
    <>
      <TransparencyPanel role="developer" />
      {demoEnabled ? <DemoDeveloperConsole /> : null}
    </>
  );
}
