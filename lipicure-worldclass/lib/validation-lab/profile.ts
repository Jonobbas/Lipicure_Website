// Optional professional profile — anonymous participation is the default.
// Three separate consents, all default off:
//   store     — keep these professional details (required to store any detail);
//   followup  — contact me about a follow-up conversation (needs email or LinkedIn);
//   updates   — send me research updates (needs email).
// An email or LinkedIn URL without a contact purpose is refused: there is no reason to keep it.
// Profiles are kept apart from research records and never published.
// Adapted from PURE-VOC-001 public/profile.js.
import type { ProfileRecord } from './schemas.ts';

export const PROFILE_CONSENT_VERSION = 'lc-profile-consent-1';

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export const isValidEmail = (e: unknown) => typeof e === 'string' && e.length <= 254 && EMAIL_RE.test(e.trim()) && !/\.\./.test(e);

const LIMITS = { name: 100, designation: 100, organisation: 120 } as const;
const NO_CONTACT_IN_TEXT = /(https?:\/\/|www\.|@|\+?\d[\d\s().-]{7,}\d)/i;
const FORMULA = /^[=+\-@\t\r]/; // spreadsheet formula injection
const LINKEDIN = /^https:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]{3,100}\/?$/;
const clean = (v: unknown) => String(v ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

// ISO 3166-1 alpha-2 country codes; display names come from Intl.DisplayNames in the browser.
export const COUNTRIES = 'AE AR AT AU BD BE BH BR CA CH CL CN CO CZ DE DK EG ES FI FR GB GR HK ID IE IL IN IR IS IT JP KE KR KW LK MM MV MX MY NG NL NO NP NZ OM PE PH PK PL PT QA RU SA SE SG TH TR TW TZ UA US VN ZA'.split(' ');
export const PROFILE_FIELDS = ['name', 'country', 'designation', 'organisation', 'linkedin', 'email', 'consentStore', 'consentFollowup', 'consentUpdates'] as const;
export type ProfileInput = Partial<Record<'name' | 'country' | 'designation' | 'organisation' | 'linkedin' | 'email', string>> &
  Partial<Record<'consentStore' | 'consentFollowup' | 'consentUpdates', boolean>>;

export type ProfileResult = { ok: true; profile: ProfileRecord | null } | { ok: false; errors: Record<string, string> };

export function validateProfile(input: ProfileInput = {}): ProfileResult {
  const v = {
    name: clean(input.name), country: clean(input.country).toUpperCase(), designation: clean(input.designation),
    organisation: clean(input.organisation), linkedin: clean(input.linkedin), email: clean(input.email).toLowerCase(),
  };
  const consent = { store: input.consentStore === true, followup: input.consentFollowup === true, updates: input.consentUpdates === true };
  const errors: Record<string, string> = {};
  for (const k of ['name', 'designation', 'organisation'] as const) {
    if (v[k].length > LIMITS[k]) errors[k] = `Please keep this under ${LIMITS[k]} characters.`;
    else if (v[k] && NO_CONTACT_IN_TEXT.test(v[k])) errors[k] = 'Please do not include links, email addresses or phone numbers here.';
    else if (v[k] && FORMULA.test(v[k])) errors[k] = 'Please start with a letter or number.';
  }
  if (v.country && !COUNTRIES.includes(v.country)) errors.country = 'Please choose a country from the list.';
  if (v.linkedin && !LINKEDIN.test(v.linkedin)) errors.linkedin = 'Please use a LinkedIn profile address like https://www.linkedin.com/in/your-name';
  if (v.email && !isValidEmail(v.email)) errors.email = 'That email address does not look valid.';
  const any = Object.values(v).some(Boolean);
  if (!any && !consent.store && !consent.followup && !consent.updates) return { ok: true, profile: null };
  if (any && !consent.store) errors.consentStore = 'Tick “Store these details” to keep them, or clear the fields to stay anonymous.';
  if (!any && consent.store) errors.consentStore = 'There are no details to store.';
  if (consent.followup && !v.email && !v.linkedin) errors.consentFollowup = 'Add an email address or LinkedIn profile so we can contact you, or untick this.';
  if (consent.updates && !v.email) errors.consentUpdates = 'Add an email address to receive research updates, or untick this.';
  if ((v.email || v.linkedin) && !consent.followup && !consent.updates && !errors.email) errors.email = 'Choose what we may contact you about, or remove your email and LinkedIn address.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    profile: {
      name: v.name || null, country: v.country || null, designation: v.designation || null, organisation: v.organisation || null,
      linkedin: v.linkedin || null, email: v.email || null,
      consent_store: true, consent_followup: consent.followup, consent_updates: consent.updates, consent_version: PROFILE_CONSENT_VERSION,
    },
  };
}
