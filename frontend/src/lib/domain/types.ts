import type { Decision } from "./decision";
import type { Reason } from "./reasons";

/** A null always means "the backend did not provide this", never zero or empty. */

export interface EmailDetails {
  sender: string | null;
  recipient: string | null;
  subject: string | null;
  /** The raw Date header, exactly as written by the sender. */
  dateHeader: string | null;
  messageId: string | null;
}

export type LinkRisk = "low" | "medium" | "high" | "invalid";

export type LinkFinding =
  | { code: "plain_http" | "long_url" | "ip_host" | "external_domain" | "no_valid_host" }
  | { code: "other"; text: string };

export interface AnalyzedLink {
  url: string;
  host: string | null;
  registeredDomain: string | null;
  /** The backend's score for this link alone; high starts at 30, not at 70. */
  riskScore: number;
  risk: LinkRisk;
  /** Null in a stored record, which keeps the score but not what led to it. */
  findings: LinkFinding[] | null;
}

export type VirusTotalFailure = "no_api_key" | "unauthorized" | "quota" | "other";

export type VirusTotalCheck =
  | {
      url: string;
      outcome: "report";
      malicious: number;
      suspicious: number;
      harmless: number;
      undetected: number;
    }
  | { url: string; outcome: "no_report" }
  | { url: string; outcome: "failed"; failure: VirusTotalFailure };

export interface Attachment {
  /** Null when the message gave the attachment no name. */
  filename: string | null;
  contentType: string | null;
  size: number | null;
  sha256: string | null;
}

export interface Analysis {
  /** The backend's number for this email, in every endpoint. */
  id: number;
  decision: Decision;
  riskScore: number;
  /** Null in a stored record: the database does not keep the reasons. */
  reasons: Reason[] | null;
  email: EmailDetails;
  /** The spam score Proxmox Mail Gateway wrote into the message. */
  gatewayScore: number | null;
  links: AnalyzedLink[];
  /** Null in a stored record: it does not say whether VirusTotal was asked. */
  virusTotal: { requested: boolean; checks: VirusTotalCheck[] } | null;
  attachments: Attachment[];
}

/** The same email read back from the database, with less detail. */
export interface StoredAnalysis extends Analysis {
  /** ISO 8601 in UTC. */
  analyzedAt: string | null;
}

/** One line of a list. */
export interface StoredEmail {
  id: number;
  sender: string | null;
  subject: string | null;
  /** ISO 8601 in UTC. */
  analyzedAt: string | null;
  riskScore: number | null;
  decision: Decision | null;
}

export interface DashboardStats {
  total: number;
  delivered: number;
  tagged: number;
  quarantined: number;
  averageRiskScore: number;
}

export interface QuarantinePage {
  /** All quarantined emails, of which `emails` is one page. */
  total: number;
  emails: StoredEmail[];
}

export interface ThreatReport {
  /** Emails with a Tag or Quarantine decision. */
  total: number;
  tagged: number;
  quarantined: number;
  averageRiskScore: number;
  /** At most ten, the highest score first. */
  top: StoredEmail[];
}
