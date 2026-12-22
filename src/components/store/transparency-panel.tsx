import { demoEnabled } from "@/lib/demo";
import { listApps } from "@/lib/store-catalog-db";
import { SectionHeading } from "@/components/store/section-heading";
import { TransparencyForm } from "@/components/store/transparency-form";
import { panelClass, statusLabels } from "@/components/store/transparency";
import { listings } from "@/server/listings";
import { policyRules } from "@/server/transparency/policy";
import { getTransparencyReport } from "@/server/transparency/store";

export async function TransparencyPanel({ role }: { role: "operator" | "developer" }) {
  const [demoApps, { cases }] = await Promise.all([
    demoEnabled ? listApps() : [],
    getTransparencyReport(),
  ]);

  return (
    <section className={panelClass}>
      <SectionHeading
        title={role === "operator" ? "Record a decision" : "Reviews and appeals"}
        description={
          role === "operator"
            ? "Everything recorded here is public right away."
            : "Submit a version, or appeal a rejection or removal once."
        }
        href="/transparency"
        action="Public log"
      />
      <TransparencyForm
        role={role}
        apps={[...listings, ...demoApps].map(({ slug, name }) => ({ slug, name }))}
        cases={cases.map((item) => ({
          id: item.id,
          label: `${item.id} ${item.appName} (${statusLabels[item.status]})`,
        }))}
        rules={policyRules.map(({ id, title }) => ({ id, title }))}
      />
    </section>
  );
}
