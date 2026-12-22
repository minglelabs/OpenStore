"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";

import { recordTransparencyEvent } from "@/app/_actions/transparency-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Action = { type: string; label: string; opensCase?: boolean; citesRules?: boolean };

const actions: Record<"operator" | "developer", Action[]> = {
  operator: [
    { type: "REVIEW_STARTED", label: "Start review" },
    { type: "REVIEW_APPROVED", label: "Approve" },
    { type: "REVIEW_REJECTED", label: "Reject", citesRules: true },
    { type: "REMOVAL_NOTICED", label: "Send removal notice", opensCase: true, citesRules: true },
    { type: "APP_REMOVED", label: "Remove app" },
    { type: "REMOVAL_WITHDRAWN", label: "Withdraw removal notice" },
    { type: "APPEAL_GRANTED", label: "Grant appeal" },
    { type: "APPEAL_DENIED", label: "Deny appeal" },
  ],
  developer: [
    { type: "REVIEW_SUBMITTED", label: "Submit version for review", opensCase: true },
    { type: "APPEAL_FILED", label: "File an appeal" },
  ],
};

const selectClass =
  "h-12 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm text-[var(--ink-strong)]";

export function TransparencyForm({
  role,
  apps,
  cases,
  rules,
}: {
  role: "operator" | "developer";
  apps: { slug: string; name: string }[];
  cases: { id: string; label: string }[];
  rules: { id: string; title: string }[];
}) {
  const [state, submit, isPending] = useActionState(recordTransparencyEvent, null);
  const [type, setType] = useState(actions[role][0].type);
  const action = actions[role].find((item) => item.type === type) ?? actions[role][0];

  return (
    <form
      className="mt-5 grid gap-4 text-sm md:grid-cols-2"
      onSubmit={(event) => {
        // A form `action` clears every field, even when the server refuses the entry.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => submit(formData));
      }}
    >
      <label className="space-y-2">
        <span className="font-medium">Action</span>
        <select
          className={selectClass}
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          {actions[role].map((item) => (
            <option key={item.type} value={item.type}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {action.opensCase ? (
        <>
          <label className="space-y-2">
            <span className="font-medium">App</span>
            <select className={selectClass} name="appSlug" required>
              {apps.map((app) => (
                <option key={app.slug} value={app.slug}>
                  {app.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="font-medium">Version</span>
            <Input name="appVersion" placeholder="1.2.0" required />
          </label>
        </>
      ) : (
        <label className="space-y-2">
          <span className="font-medium">Case</span>
          <select className={selectClass} name="caseId" required>
            {cases.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {action.citesRules ? (
        <fieldset className="space-y-2 md:col-span-2">
          <legend className="font-medium">Rules this decision relies on</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {rules.map((rule) => (
              <label key={rule.id} className="flex items-center gap-2">
                <input name="ruleIds" type="checkbox" value={rule.id} />
                {rule.id} {rule.title}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {type === "REMOVAL_NOTICED" ? (
        <label className="flex items-center gap-2 md:col-span-2">
          <input name="emergency" type="checkbox" />
          Emergency: skip the notice period
        </label>
      ) : null}
      <label className="space-y-2 md:col-span-2">
        <span className="font-medium">Public statement</span>
        <Textarea name="statement" required={type !== "REVIEW_STARTED"} />
        <span className="block text-[var(--ink-soft)]">
          Published permanently. It cannot be edited or deleted, so leave out personal data.
        </span>
      </label>
      <label className="space-y-2">
        <span className="font-medium">Your actor key</span>
        <Input autoComplete="off" name="actorKey" required type="password" />
      </label>
      <div className="flex items-end">
        <Button disabled={isPending} type="submit">
          {isPending ? "Publishing..." : "Publish to the log"}
        </Button>
      </div>
      {state ? (
        <p aria-live="polite" className="font-medium md:col-span-2">
          {state.message}{" "}
          {state.caseId ? (
            <Link className="text-[var(--accent-strong)]" href={`/transparency/${state.caseId}`}>
              Open {state.caseId}
            </Link>
          ) : null}
        </p>
      ) : null}
    </form>
  );
}
