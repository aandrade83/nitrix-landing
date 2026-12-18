import type { Locale } from "@/lib/i18n/config";
import { TRADEMARK } from "@/lib/trademark";

/**
 * SEO-002: single source of truth for the people and legal entities behind NitricX.
 * lib/seo/jsonld.ts builds the structured data from here; the About page and the footer
 * read the same values, so visible text and JSON-LD cannot drift apart.
 *
 * Three distinct entities:
 *   - Brand "NitricX" (commercial brand, #brand / #organization in jsonld.ts)
 *   - Person: the founder (#founder)
 *   - Legal entity: the LLC that filed the NITRICX trademark application (#legal-entity)
 *
 * Only verified, already-published facts belong here. Lists left empty are NOT emitted.
 * To add a pending value (docs/implementation/SEO_002_FOUNDER_CORPORATE_ENTITY_REPORT.md §9),
 * put the confirmed value in the list and update the `sameAs` rule in tests/seo/jsonld.spec.ts,
 * which blocks unapproved social profiles. Never add placeholders.
 */

export interface PersonEntity {
  name: string;
  jobTitle: Record<Locale, string>;
  /** Other confirmed forms of the name (e.g. full legal name). Pending confirmation. */
  alternateNames: readonly string[];
  /** Official, confirmed profile URLs (e.g. LinkedIn). Pending confirmation. */
  sameAs: readonly string[];
}

export interface LegalEntity {
  /** Name as filed with the USPTO, plus the entity designator shown on the site */
  legalName: string;
  description: Record<Locale, string>;
  /** Official, confirmed corporate profile URLs. Pending confirmation. */
  sameAs: readonly string[];
}

export const FOUNDER: PersonEntity = {
  name: "Giovanni Carlo Palumbo",
  // Title already published on the About page
  jobTitle: { en: "Founder & Principal", es: "Fundador y Director" },
  alternateNames: [],
  sameAs: [],
};

/**
 * The applicant of U.S. trademark application Serial No. 50255598 (USPTO TSDR, re-verified
 * 2026-12-16): "Palumbo Arosemena Holdings", LIMITED LIABILITY COMPANY organized in WYOMING.
 * Wyoming is the state of organization, not a place of business: no address is published.
 */
export const LEGAL_ENTITY: LegalEntity = {
  legalName: TRADEMARK.owner,
  description: {
    en: `Limited liability company organized in Wyoming, United States. Applicant for U.S. trademark application Serial No. ${TRADEMARK.serialNumber} for the ${TRADEMARK.mark} mark.`,
    es: `Sociedad de responsabilidad limitada constituida en Wyoming, Estados Unidos. Solicitante de la marca ${TRADEMARK.mark} ante la USPTO (solicitud N.º ${TRADEMARK.serialNumber}).`,
  },
  sameAs: [],
};
