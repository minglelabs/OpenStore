import { DemoOpsConsole } from "@/components/store/demo-ops-console";
import { TransparencyPanel } from "@/components/store/transparency-panel";
import { demoEnabled } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default function OpsConsolePage() {
  return (
    <>
      <TransparencyPanel role="operator" />
      {demoEnabled ? <DemoOpsConsole /> : null}
    </>
  );
}
