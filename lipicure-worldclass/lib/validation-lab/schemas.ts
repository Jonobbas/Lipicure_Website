// Types for the LipiCure Venture Validation Lab research record (schema lc-vvl-1).
// Research records and professional profiles are separate types and are stored separately.
import type { Category } from './taxonomy.ts';
import type { ConversationClass, ReleaseMode, RouteKey } from './protocol.ts';

/** Every evidence field states whether it was recorded, inferred by rules, a hypothesis or unknown. */
export type FieldStatus = 'recorded' | 'inferred' | 'hypothesis' | 'unknown';

/**
 * Three evidence streams (handoff §3). The chatbot creates only 'chatbot_interview' records.
 * Founder-led interviews and secondary evidence use the same record shape via the founder template
 * (docs/validation-lab/EVIDENCE_LOG_TEMPLATE.md) and must never be merged into chatbot counts silently.
 */
export type EvidenceStream = 'chatbot_interview' | 'founder_interview' | 'secondary_evidence';

export type UnaidedProblem = {
  index: number;
  text: string;
  followup_prompt: string | null;
  followup_answer: string | null;
  followup2_prompt: string | null;
  followup2_answer: string | null;
  candidate_codes: Category[];
  coding_source: 'rules';
  coding_status: 'candidate_unreviewed';
  correction_after_prompted_exposure: string | null;
};

export type ResearchRecord = {
  schema_version: string;
  programme_id: string;
  protocol_version: string;
  consent_version: string;
  release_mode: ReleaseMode;
  synthetic: boolean;
  response_id: string;
  respondent_key: string | null;
  case_key: string | null;
  withdrawal_reference: string;
  collected_at: string;
  evidence_stream: EvidenceStream;
  respondent_route: { key: RouteKey; label: string; conversation_class: ConversationClass };
  primary_market_research: { eligible: boolean; reason: string };
  evidence_basis: 'firsthand' | 'secondhand' | 'unknown';
  participation: 'anonymous' | 'profile_offered';
  respondent_context: { role: string | null; segment: string | null; experience_band: string | null; region: string | null; org_size: string | null };
  candidate_market_segment: string | null;
  recent_case: string | null;
  problems: UnaidedProblem[];
  prompted_status: 'ranked' | 'none_selected';
  prompted: { rank: number; category: Category; severity: string | null; frequency: string | null; basis: string | null }[];
  consequence: { categories: string[]; for_category: Category | null };
  frequency: string | null;
  severity: string | null;
  current_workaround: { approach: string | null; description: string | null };
  specification: { tests: string[]; acceptance_criteria: string | null };
  decision_making_unit: {
    end_user: string | null; champion: string | null; influencer: string | null;
    technical_approver: string | null; veto_holder: string | null; economic_buyer: string | null;
  } | null;
  economics: {
    purchase_unit: string | null; volume_band: string | null; transaction_frequency: string | null;
    spending_range: string | null; similar_organisations: string | null;
  } | null;
  expert_evidence: string | null;
  adoption_barriers: string[];
  pilot_interest: string | null;
  referral: { offered: boolean; description: string | null };
  followup_consent: boolean;
  de_steps: {
    step1_market_segmentation: { segment: string | null; role: string | null; region: string | null; status: FieldStatus };
    step2_beachhead_market: { candidate_segment: string | null; status: FieldStatus; declared: false; note: string };
    step3_end_user_profile: { end_user: string | null; role: string | null; problems: number; status: FieldStatus };
    step4_bottom_up_tam_inputs: {
      purchase_unit: string | null; volume_band: string | null; spending_range: string | null; similar_organisations: string | null; status: FieldStatus;
    };
    later_steps_note: string;
  };
  field_status: Record<string, FieldStatus>;
  missing_evidence: string[];
  recommended_follow_up: string[];
  quality_flags: string[];
};

/** Optional professional profile. Stored separately from the research record, linked only by withdrawal reference. */
export type ProfileRecord = {
  name: string | null;
  country: string | null;
  designation: string | null;
  organisation: string | null;
  linkedin: string | null;
  email: string | null;
  consent_store: true;
  consent_followup: boolean;
  consent_updates: boolean;
  consent_version: string;
};
