import type { Locale } from "@/lib/i18n/config";

/**
 * Single source of truth for the NITRICX trademark status.
 *
 * Verified against the official USPTO TSDR record on 2026-12-14 (re-verified 2026-12-16, SEO-002):
 * mark NITRICX (standard characters), U.S. Serial No. 50255598, filed Dec. 07, 2026,
 * Class 032, status "LIVE/APPLICATION/Awaiting Examination".
 *
 * It is an APPLICATION, not a registration: use ™, never ®, and never call it
 * "registered" until the USPTO issues a registration. When that happens, update
 * `status`, `symbol` and the texts below (and add the registration number); every
 * component reads from here.
 *
 * Public messaging (TM-002, founder request): use ™ without stressing that the application is
 * pending. Public texts say "U.S. trademark application" / "application filed with the USPTO"
 * and keep the serial number and the USPTO record link in Credentials. `status` stays "pending"
 * because that is the real legal status; it is not shown as a commercial label.
 *
 * Usage (SEO-002 trademark review): write TRADEMARK_DISPLAY ("NITRICX™") in prominent
 * commercial mentions: the home title, the first mention in each page introduction, the
 * footer notice, Credentials and legal lines. Running copy, URLs, alt text, identifiers and
 * structured data keep the plain brand name. Never write "NitricX™" or any ® form.
 */
export const TRADEMARK = {
  mark: "NITRICX",
  symbol: "™",
  status: "pending",
  serialNumber: "50255598",
  filingDate: "2026-12-07",
  owner: "Palumbo Arosemena Holdings LLC",
  recordUrl:
    "https://tsdr.uspto.gov/#caseNumber=50255598&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch",
} as const;

/** "NITRICX™" */
export const TRADEMARK_DISPLAY = `${TRADEMARK.mark}${TRADEMARK.symbol}`;

/** Attributes for any link to the official USPTO record (opens in a new tab) */
export const trademarkLinkProps = {
  href: TRADEMARK.recordUrl,
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

export const trademarkText: Record<
  Locale,
  {
    /** Short label for the Credentials card (TM-002: neutral, no "pending") */
    status: string;
    /** "U.S. Application Serial No. 50255598" */
    serial: string;
    /** Call to action for the USPTO record link */
    viewRecord: string;
    /** Footer notice (SEO-002: ownership only; the status and serial live in Credentials) */
    footer: string;
    /** Legal statement on ownership (TM-002: the pending-status sentence was removed) */
    legal: string;
  }
> = {
  en: {
    status: "U.S. Trademark Application",
    serial: `U.S. Application Serial No. ${TRADEMARK.serialNumber}`,
    viewRecord: "View official USPTO record",
    footer: `${TRADEMARK_DISPLAY} is a trademark of ${TRADEMARK.owner}.`,
    legal: `${TRADEMARK_DISPLAY} is a trademark of ${TRADEMARK.owner}.`,
  },
  es: {
    status: "Solicitud de registro de marca en EE. UU.",
    serial: `Solicitud de EE. UU. N.º ${TRADEMARK.serialNumber}`,
    viewRecord: "Consultar expediente oficial USPTO",
    footer: `${TRADEMARK_DISPLAY} es una marca comercial de ${TRADEMARK.owner}.`,
    legal: `${TRADEMARK_DISPLAY} es una marca comercial de ${TRADEMARK.owner}.`,
  },
};
