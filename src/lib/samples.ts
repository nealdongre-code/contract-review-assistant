import playbookText from "../../samples/playbook-cobaltreach-standard.md?raw";
import ndaText from "../../samples/mutual-nda-orchidline.md?raw";
import saasText from "../../samples/saas-agreement-lumenvale.md?raw";
import contractorText from "../../samples/contractor-agreement-saltmarsh.md?raw";
import type { Playbook } from "./types";

export const DEFAULT_PLAYBOOK: Playbook = {
  id: "cobaltreach-standard",
  name: "Cobaltreach standard commercial playbook",
  text: playbookText.trim(),
};

export interface SampleContract {
  id: string;
  name: string;
  text: string;
}

/** Fictional sample contracts. They contain no real client or confidential information. */
export const SAMPLE_CONTRACTS: SampleContract[] = [
  { id: "saas", name: "SaaS subscription agreement (Lumenvale Software)", text: saasText },
  { id: "nda", name: "Mutual NDA (Orchidline Robotics)", text: ndaText },
  { id: "contractor", name: "Contractor agreement (Saltmarsh Creative Agency)", text: contractorText },
];
