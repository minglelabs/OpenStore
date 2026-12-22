/**
 * The public rulebook. Every rejection and removal must cite rules from this file,
 * so changing store policy always leaves a public diff in git.
 *
 * Bump `policyVersion` whenever a rule or a time limit changes. Past log entries keep
 * the version they were decided under.
 */
export const policyVersion = "2026.12.1";

export const policyTimings = {
  reviewHours: 48,
  removalNoticeDays: 14,
  appealDays: 7,
} as const;

export type PolicyRule = {
  id: string;
  title: string;
  summary: string;
  /** Emergency rules allow removal without the normal notice period. */
  emergencyEligible: boolean;
};

export const policyRules: PolicyRule[] = [
  {
    id: "SAFE-1",
    title: "Malware and device harm",
    summary:
      "Apps must not install malware, exploit the device, or damage user data.",
    emergencyEligible: true,
  },
  {
    id: "SAFE-2",
    title: "Child safety",
    summary: "Apps must not contain or enable the sexual exploitation of children.",
    emergencyEligible: true,
  },
  {
    id: "PRIV-1",
    title: "Undisclosed data collection",
    summary:
      "Apps must disclose what personal data they collect, why, and who receives it.",
    emergencyEligible: false,
  },
  {
    id: "PRIV-2",
    title: "Credential and payment theft",
    summary: "Apps must not deceive people into handing over credentials or money.",
    emergencyEligible: true,
  },
  {
    id: "HON-1",
    title: "Misleading listing",
    summary:
      "The name, screenshots, and description must match what the app actually does.",
    emergencyEligible: false,
  },
  {
    id: "HON-2",
    title: "Impersonation",
    summary: "Apps must not pose as another developer, brand, or public institution.",
    emergencyEligible: false,
  },
  {
    id: "QUAL-1",
    title: "Broken core function",
    summary: "The submitted build must launch and perform its main advertised function.",
    emergencyEligible: false,
  },
  {
    id: "LAW-1",
    title: "Legal order",
    summary:
      "A binding legal order requires the action. The statement names the authority and jurisdiction unless the law forbids it.",
    emergencyEligible: true,
  },
];

export const storeCommitments: string[] = [
  "Every review decision and removal is published, including the reason and the rule it relies on.",
  "Competing with OpenStore, criticizing OpenStore, or using another payment provider is never a reason for rejection or removal.",
  `Submissions are decided within ${policyTimings.reviewHours} hours. Late decisions are counted publicly.`,
  `Developers get ${policyTimings.removalNoticeDays} days of notice before a removal, except under rules marked as emergency.`,
  `Every rejection and removal can be appealed once. A different operator decides within ${policyTimings.appealDays} days.`,
];

export function getPolicyRule(id: string) {
  return policyRules.find((rule) => rule.id === id);
}

export function getPolicySnapshot() {
  return {
    version: policyVersion,
    timings: policyTimings,
    commitments: storeCommitments,
    rules: policyRules,
  };
}
