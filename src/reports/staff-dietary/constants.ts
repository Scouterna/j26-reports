/**
 * Hardcoded question/choice tables for the staff dietary report.
 *
 * All IDs and dates below were taken from the live Scoutnet form definitions
 * (staff project forms 43853 "Funktionär" + 43854 "Medföljande barn", and
 * participants project form 43844). They are hardcoded on purpose — this is a
 * purpose-built report against frozen forms, so we don't discover them at
 * runtime. To regenerate, re-run the discovery script against the questions
 * endpoint. Year is 2026.
 */

// --- Populations ---------------------------------------------------------

export type PopulationKind = "staff" | "leader-staff" | "child";

/** Staff project fees. */
export const FEE_STAFF = 32207; // "Funktionär"
export const FEE_CHILD = 32359; // "Medföljande barn till funktionär"
export const FEE_GUEST = 32810; // "Gäst" — leftovers, intentionally ignored

/** Leader-staff identification in the participants project (either signal). */
export const FEE_LEADER = 32348; // "Ledarfunktionär"
export const Q_LEADER_CHECKBOX = "89316"; // "Ledarfunktionär under lägerveckan" (="1")

export const POPULATION_LABELS: Record<PopulationKind, string> = {
	staff: "Funktionär",
	"leader-staff": "Ledarfunktionär",
	child: "Medföljande barn",
};

/** Dedup priority when one member_no matches several populations (first wins). */
export const POPULATION_PRIORITY: PopulationKind[] = [
	"staff",
	"leader-staff",
	"child",
];

// --- Days ----------------------------------------------------------------

export type IsoDate = string; // "2026-07-11"

export interface Period {
	key: "forlager" | "lager" | "postcamp";
	label: string;
	/** Option id of this period within Q90174 ("Perioder du önskar delta"). */
	selectOptionId: string;
	/** Boolean question "I can't attend all days of this period". */
	cantAttendAllQ: string;
	/** Multiselect question listing the absence days (option id -> date). */
	absenceQ: string;
	/** All days of the period (option id -> ISO date). Derived from absenceQ. */
	days: Record<string, IsoDate>;
}

/** Q90174 "Perioder du önskar delta" — staff/child period multiselect. */
export const Q_STAFF_PERIODS = "90174";

/**
 * Boolean "Jag har dubbelkollat att ovan datum stämmer för min
 * deltagandeperiod" (staff form only). Used by an opt-in filter that applies to
 * staff only — children and leader-staff are never excluded by it.
 */
export const Q_STAFF_DATES_CONFIRMED = "111761";

export const PERIODS: Period[] = [
	{
		key: "forlager",
		label: "Förläger",
		selectOptionId: "61759",
		cantAttendAllQ: "90175",
		absenceQ: "90176",
		days: {
			"61762": "2026-07-11",
			"61763": "2026-07-12",
			"61764": "2026-07-13",
			"61765": "2026-07-14",
			"61766": "2026-07-15",
			"61767": "2026-07-16",
			"61768": "2026-07-17",
			"61769": "2026-07-18",
			"61770": "2026-07-19",
			"61771": "2026-07-20",
			"61772": "2026-07-21",
			"61787": "2026-07-22",
		},
	},
	{
		key: "lager",
		label: "Lägerperioden",
		selectOptionId: "61760",
		cantAttendAllQ: "90179",
		absenceQ: "90180",
		days: {
			"61773": "2026-07-22",
			"61774": "2026-07-23",
			"61775": "2026-07-24",
			"61776": "2026-07-25",
			"61777": "2026-07-26",
			"61778": "2026-07-27",
			"61779": "2026-07-28",
			"61780": "2026-07-29",
			"61781": "2026-07-30",
			"61782": "2026-07-31",
			"61783": "2026-08-01",
			"61784": "2026-08-02",
			"61785": "2026-08-03",
		},
	},
	{
		key: "postcamp",
		label: "Efterläger",
		selectOptionId: "61761",
		cantAttendAllQ: "90181",
		absenceQ: "90183",
		days: {
			"61786": "2026-08-03",
			"61788": "2026-08-04",
			"61789": "2026-08-05",
			"61790": "2026-08-06",
			"61791": "2026-08-07",
		},
	},
];

/**
 * Q91058 "Barnet deltar på lägret följande dagar" — children's ATTEND days
 * (positive selection, unlike the staff absence lists). option id -> ISO date.
 */
export const Q_CHILD_DAYS = "91058";
export const CHILD_DAYS: Record<string, IsoDate> = {
	"73006": "2026-07-11",
	"73007": "2026-07-12",
	"73008": "2026-07-13",
	"73009": "2026-07-14",
	"73010": "2026-07-15",
	"73011": "2026-07-16",
	"73012": "2026-07-17",
	"62489": "2026-07-18",
	"62490": "2026-07-19",
	"62491": "2026-07-20",
	"62492": "2026-07-21",
	"62493": "2026-07-22",
	"62478": "2026-07-23",
	"62479": "2026-07-24",
	"62480": "2026-07-25",
	"62481": "2026-07-26",
	"62482": "2026-07-27",
	"62483": "2026-07-28",
	"62484": "2026-07-29",
	"62485": "2026-07-30",
	"62486": "2026-07-31",
	"62487": "2026-08-01",
	"62494": "2026-08-02",
	"62495": "2026-08-03",
	"62496": "2026-08-04",
	"62497": "2026-08-05",
	"73013": "2026-08-06",
	"73014": "2026-08-07",
};

/** Leader-staff attend the main camp week: 25 Jul – 1 Aug inclusive. */
export const LEADER_DAYS: IsoDate[] = [
	"2026-07-25",
	"2026-07-26",
	"2026-07-27",
	"2026-07-28",
	"2026-07-29",
	"2026-07-30",
	"2026-07-31",
	"2026-08-01",
];

/** Whole-camp day universe (11 Jul – 7 Aug), used for the day filter + aggregates. */
export const ALL_DAYS: IsoDate[] = buildRange("2026-07-11", "2026-08-07");

function buildRange(startIso: IsoDate, endIso: IsoDate): IsoDate[] {
	const out: IsoDate[] = [];
	const [sy, sm, sd] = startIso.split("-").map(Number);
	const [ey, em, ed] = endIso.split("-").map(Number);
	const start = Date.UTC(sy, sm - 1, sd);
	const end = Date.UTC(ey, em - 1, ed);
	for (let t = start; t <= end; t += 86400000) {
		out.push(new Date(t).toISOString().slice(0, 10));
	}
	return out;
}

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
