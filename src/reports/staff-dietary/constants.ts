/**
 * Hardcoded dietary question/choice tables for the staff dietary report.
 *
 * The populations, camp days and presence questions this report also needs live
 * in `#/reports/shared/camp` — they are shared with the other staff reports.
 *
 * All IDs below were taken from the live Scoutnet form definitions (staff
 * project forms 43853 "Funktionär" + 43854 "Medföljande barn", and participants
 * project form 43844). They are hardcoded on purpose — this is a purpose-built
 * report against frozen forms, so we don't discover them at runtime. To
 * regenerate, re-run the discovery script against the questions endpoint.
 */

// --- Diet ----------------------------------------------------------------

export interface DietSchema {
	/** allergen question id -> canonical label. */
	allergens: Record<string, string>;
	/** preference question id -> canonical label. */
	preferences: Record<string, string>;
	/** boolean gate; sub-answers only count when this is "1". */
	allergenGate: string;
	preferenceGate: string;
	/** free-text "Annan relevant kostinformation". */
	freeText: string;
	/** kost-consent boolean; when present, diet is hidden unless "1". */
	consent?: string;
}

/**
 * Staff form 43853. Children answer a *different* form (43854) with its own IDs
 * — see CHILD_DIET; do not reuse this schema for them. Consent (90431) gates
 * diet, same as the child and leader-staff forms.
 */
export const STAFF_DIET: DietSchema = {
	allergens: {
		"88271": "Fisk",
		"88279": "Ägg",
		"88285": "Laktos",
		"88287": "Mjölkprotein",
		"88300": "Soja",
		"88305": "Blötdjur",
		"88306": "Gluten",
		"88308": "Kräftdjur",
		"89332": "Nötter",
		"89333": "Sesam",
		"89334": "Selleri",
		"89335": "Senap",
		"89336": "Sulfit",
	},
	preferences: {
		"89337": "Äter ej nötkött",
		"89340": "Äter ej fläskkött",
		"89341": "Halal",
		"89342": "Vegan",
		"89343": "Lakto-ovo-vegetarian",
		"89344": "Pescetarian",
	},
	allergenGate: "88258",
	preferenceGate: "89331",
	freeText: "88286",
	consent: "90431",
};

/**
 * Child form 43854 — its own dietary question IDs, distinct from the staff
 * form. Dietary info was enabled on this form after the initial build, so these
 * were discovered from the live form def (questions endpoint, form_id=43854).
 * The consent question (90437) gates diet, mirroring the leader-staff form.
 */
export const CHILD_DIET: DietSchema = {
	allergens: {
		"88331": "Fisk",
		"88264": "Ägg",
		"88262": "Laktos",
		"88261": "Mjölkprotein",
		"88288": "Soja",
		"88313": "Blötdjur",
		"88338": "Gluten",
		"88330": "Kräftdjur",
		"89346": "Nötter",
		"89347": "Sesam",
		"89348": "Selleri",
		"89349": "Senap",
		"89350": "Sulfit",
	},
	preferences: {
		"89351": "Äter ej nötkött",
		"89352": "Äter ej fläskkött",
		"89353": "Halal",
		"89354": "Vegan",
		"89355": "Lakto-ovo-vegetarian",
		"89356": "Pescetarian",
	},
	allergenGate: "88267",
	preferenceGate: "89345",
	freeText: "88270",
	consent: "90437",
};

/** Participants form 43844 — used by leader-staff. */
export const PARTICIPANT_DIET: DietSchema = {
	allergens: {
		"88215": "Fisk",
		"88218": "Ägg",
		"88210": "Laktos",
		"88189": "Mjölkprotein",
		"88219": "Soja",
		"89287": "Blötdjur",
		"88202": "Gluten",
		"88209": "Kräftdjur",
		"88207": "Nötter",
		"89288": "Sesam",
		"89289": "Selleri",
		"89290": "Senap",
		"89291": "Sulfit",
	},
	preferences: {
		"89293": "Äter ej nötkött",
		"89294": "Äter ej fläskkött",
		"89295": "Halal",
		"89296": "Vegan",
		"89297": "Lakto-ovo-vegetarian",
		"89298": "Pescetarian",
	},
	allergenGate: "88199",
	preferenceGate: "89292",
	freeText: "88206",
	consent: "90424",
};

/** Canonical labels in display order (union across schemas). */
export const ALLERGEN_LABELS = [
	"Gluten",
	"Laktos",
	"Mjölkprotein",
	"Ägg",
	"Fisk",
	"Kräftdjur",
	"Blötdjur",
	"Nötter",
	"Soja",
	"Sesam",
	"Selleri",
	"Senap",
	"Sulfit",
];

export const PREFERENCE_LABELS = [
	"Vegan",
	"Lakto-ovo-vegetarian",
	"Pescetarian",
	"Halal",
	"Äter ej nötkött",
	"Äter ej fläskkött",
];
