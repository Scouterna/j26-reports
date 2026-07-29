import DownloadIcon from "@mui/icons-material/Download";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
	Box,
	Button,
	Checkbox,
	Chip,
	Collapse,
	Dialog,
	DialogActions,
	DialogContent,
	DialogContentText,
	DialogTitle,
	FormControl,
	FormControlLabel,
	InputLabel,
	ListItemText,
	MenuItem,
	OutlinedInput,
	Paper,
	Select,
	Stack,
	Switch,
	Tab,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tabs,
	Typography,
} from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import {
	createFileRoute,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { useVirtualizer } from "@tanstack/react-virtual";
import dayjs from "dayjs";
import { memo, useRef, useState } from "react";
import { BASE } from "#/lib/base";
import { PendingReport } from "#/lib/pending";
import { guardReport } from "#/lib/report-guard";
import { useAppBarTitle } from "#/lib/use-app-bar-title";
import type { PopulationKind } from "#/reports/shared/camp";
import { exportStaffDietary } from "#/reports/staff-dietary/export";
import {
	getStaffDietaryReport,
	type StaffDietaryFilters,
	type StaffDietaryResult,
} from "#/reports/staff-dietary/report";

const POPULATION_KEYS: PopulationKind[] = ["staff", "leader-staff", "child"];
const CAMP_MIN = dayjs("2026-07-11");
const CAMP_MAX = dayjs("2026-08-07");

interface Search {
	onlyCheckedIn: boolean;
	populations: PopulationKind[];
	dayFrom?: string;
	dayTo?: string;
	staffDatesConfirmed: boolean;
	tab: "people" | "summary";
}

function isPopulation(x: unknown): x is PopulationKind {
	return x === "staff" || x === "leader-staff" || x === "child";
}

function isoOrUndefined(v: unknown): string | undefined {
	return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
}

export const Route = createFileRoute("/_authenticated/reports/staff-dietary")({
	validateSearch: (s: Record<string, unknown>): Search => ({
		onlyCheckedIn: s.onlyCheckedIn === true || s.onlyCheckedIn === "true",
		// Absent → all types selected by default; a present (even empty) array is
		// the explicit selection, so clearing every type shows an empty table.
		populations: Array.isArray(s.populations)
			? s.populations.filter(isPopulation)
			: s.populations === undefined
				? [...POPULATION_KEYS]
				: [],
		dayFrom: isoOrUndefined(s.dayFrom),
		dayTo: isoOrUndefined(s.dayTo),
		staffDatesConfirmed:
			s.staffDatesConfirmed === true || s.staffDatesConfirmed === "true",
		tab: s.tab === "summary" ? "summary" : "people",
	}),
	// UI guard only; the server fns enforce the role themselves.
	beforeLoad: ({ context }) => guardReport(context.user, "staff-dietary"),
	loaderDeps: ({ search }) => ({
		onlyCheckedIn: search.onlyCheckedIn,
		populations: search.populations,
		dayFrom: search.dayFrom,
		dayTo: search.dayTo,
		staffDatesConfirmed: search.staffDatesConfirmed,
	}),
	loader: ({ deps }) => getStaffDietaryReport({ data: deps }),
	pendingComponent: PendingReport,
	component: StaffDietaryPage,
});

function StaffDietaryPage() {
	useAppBarTitle("Kostrapport funktionärer");
	const result = Route.useLoaderData();
	const search = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const router = useRouter();

	const [refreshing, setRefreshing] = useState(false);
	const [filtersOpen, setFiltersOpen] = useState(true);
	// A download must be acknowledged each time (sensitive data leaves the app).
	const [pendingFormat, setPendingFormat] = useState<"csv" | "xlsx" | null>(
		null,
	);
	const [ackChecked, setAckChecked] = useState(false);

	const patch = (p: Partial<Search>) =>
		navigate({ search: (prev) => ({ ...prev, ...p }) });

	async function handleRefresh() {
		setRefreshing(true);
		try {
			await fetch(`${BASE}/api/refresh`, { method: "POST" });
			await router.invalidate();
		} finally {
			setRefreshing(false);
		}
	}

	function requestDownload(format: "csv" | "xlsx") {
		setAckChecked(false);
		setPendingFormat(format);
	}

	const filters: StaffDietaryFilters = {
		onlyCheckedIn: search.onlyCheckedIn,
		populations: search.populations,
		dayFrom: search.dayFrom,
		dayTo: search.dayTo,
		staffDatesConfirmed: search.staffDatesConfirmed,
	};

	async function performDownload(format: "csv" | "xlsx") {
		const file = await exportStaffDietary({ data: { filters, format } });
		const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
		const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
		const a = document.createElement("a");
		a.href = url;
		// Local-time stamp, e.g. kostrapport_2026-07-17_23:12.csv
		a.download = `kostrapport_${dayjs().format("YYYY-MM-DD_HH:mm")}.${format}`;
		a.click();
		URL.revokeObjectURL(url);
	}

	return (
		<Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
			<Dialog
				open={pendingFormat !== null}
				onClose={() => setPendingFormat(null)}
				maxWidth="sm"
			>
				<DialogTitle>Hantering av känsliga uppgifter</DialogTitle>
				<DialogContent>
					<DialogContentText>
						Filen du laddar ner innehåller känsliga personuppgifter (kost- och
						hälsoinformation). Du ansvarar för att radera listan – nedladdade
						filer och utskrifter – så snart du är klar med ditt arbete.
					</DialogContentText>
					<FormControlLabel
						sx={{ mt: 2 }}
						control={
							<Checkbox
								checked={ackChecked}
								onChange={(e) => setAckChecked(e.target.checked)}
							/>
						}
						label="Jag förstår och raderar listan när jag är klar."
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPendingFormat(null)}>Avbryt</Button>
					<Button
						variant="contained"
						disabled={!ackChecked}
						startIcon={<DownloadIcon />}
						onClick={() => {
							const fmt = pendingFormat;
							setPendingFormat(null);
							if (fmt) void performDownload(fmt);
						}}
					>
						Ladda ner
					</Button>
				</DialogActions>
			</Dialog>

			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
				sx={{ borderBottom: 1, borderColor: "divider" }}
			>
				<Tabs value={search.tab} onChange={(_, v) => patch({ tab: v })}>
					<Tab label="Personer" value="people" />
					<Tab label="Sammanställning" value="summary" />
				</Tabs>
				<Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
					<Typography variant="body2" color="text.secondary">
						Senast uppdaterad:{" "}
						{result.dataFetchedAt
							? dayjs(result.dataFetchedAt).format("YYYY-MM-DD HH:mm")
							: "—"}
					</Typography>
					<Button
						size="small"
						startIcon={<RefreshIcon />}
						onClick={handleRefresh}
						loading={refreshing}
						loadingPosition="start"
					>
						Uppdatera
					</Button>
					<Button
						size="small"
						variant="outlined"
						startIcon={<DownloadIcon />}
						onClick={() => requestDownload("csv")}
					>
						CSV
					</Button>
					<Button
						size="small"
						variant="outlined"
						startIcon={<DownloadIcon />}
						onClick={() => requestDownload("xlsx")}
					>
						Excel
					</Button>
				</Stack>
			</Stack>

			<Paper variant="outlined" sx={{ p: 1.5 }}>
				<Stack direction="row" alignItems="center" gap={1}>
					<Button
						size="small"
						color="inherit"
						onClick={() => setFiltersOpen((o) => !o)}
						startIcon={filtersOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
					>
						Filter
					</Button>
					<Typography
						variant="body2"
						color="text.secondary"
						sx={{ ml: "auto" }}
					>
						{result.people.length} av {result.totalBeforeFilters}
					</Typography>
				</Stack>
				<Collapse in={filtersOpen} timeout={0} unmountOnExit>
					<LocalizationProvider dateAdapter={AdapterDayjs}>
						<Stack
							direction="row"
							flexWrap="wrap"
							gap={2}
							alignItems="center"
							sx={{ pt: 2 }}
						>
							<FormControlLabel
								control={
									<Switch
										checked={search.onlyCheckedIn}
										onChange={(e) => patch({ onlyCheckedIn: e.target.checked })}
									/>
								}
								label="Endast incheckade"
							/>

							<FormControl size="small" sx={{ minWidth: 200 }}>
								<InputLabel>Deltagartyper</InputLabel>
								<Select
									multiple
									value={search.populations}
									input={<OutlinedInput label="Deltagartyper" />}
									renderValue={(sel) =>
										sel
											.map(
												(k) =>
													result.populations.find((p) => p.key === k)?.label ??
													k,
											)
											.join(", ")
									}
									onChange={(e) =>
										patch({
											populations: (typeof e.target.value === "string"
												? e.target.value.split(",")
												: e.target.value
											).filter(isPopulation),
										})
									}
								>
									{POPULATION_KEYS.map((k) => (
										<MenuItem key={k} value={k}>
											<Checkbox checked={search.populations.includes(k)} />
											<ListItemText
												primary={
													result.populations.find((p) => p.key === k)?.label ??
													k
												}
											/>
										</MenuItem>
									))}
								</Select>
							</FormControl>

							<DatePicker
								label="Från"
								value={search.dayFrom ? dayjs(search.dayFrom) : null}
								minDate={CAMP_MIN}
								maxDate={CAMP_MAX}
								onChange={(v) =>
									patch({
										dayFrom: v?.isValid() ? v.format("YYYY-MM-DD") : undefined,
									})
								}
								slotProps={{
									field: { clearable: true },
									textField: { size: "small", sx: { width: 150 } },
								}}
							/>
							<DatePicker
								label="Till"
								value={search.dayTo ? dayjs(search.dayTo) : null}
								minDate={CAMP_MIN}
								maxDate={CAMP_MAX}
								onChange={(v) =>
									patch({
										dayTo: v?.isValid() ? v.format("YYYY-MM-DD") : undefined,
									})
								}
								slotProps={{
									field: { clearable: true },
									textField: { size: "small", sx: { width: 150 } },
								}}
							/>

							<FormControlLabel
								control={
									<Switch
										checked={search.staffDatesConfirmed}
										onChange={(e) =>
											patch({ staffDatesConfirmed: e.target.checked })
										}
									/>
								}
								label="Endast funktionärer med bekräftade datum"
							/>
						</Stack>
					</LocalizationProvider>
				</Collapse>
			</Paper>

			<Box
				sx={{
					flex: 1,
					minHeight: 0,
					display: "flex",
					flexDirection: "column",
				}}
			>
				{search.tab === "people" ? (
					<PeopleTable result={result} />
				) : (
					<Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
						<SummaryView result={result} />
					</Box>
				)}
			</Box>
		</Stack>
	);
}

type Result = StaffDietaryResult;

/** ISO "2026-07-11" -> "11/7". */
function dayLabel(iso: string): string {
	const [, m, d] = iso.split("-");
	return `${Number(d)}/${Number(m)}`;
}

// Fixed body-row height, enforced in CSS (`& tbody tr`) and used as the exact
// virtualizer size — no per-row measurement needed.
const ROW_HEIGHT = 41;

// Fixed column widths. Virtualization constantly swaps which rows are mounted, so
// the table must use a fixed layout (widths derived from the header, not the
// currently-visible rows) — otherwise widths would jitter as you scroll.
const COL = {
	name: 200,
	memberNo: 92,
	population: 150,
	checkedIn: 96,
	datesConfirmed: 40,
	days: 64,
	diet: 34,
	other: 220,
	day: 34,
} as const;

/** Header cell whose label reads bottom-to-top, bottom-aligned. */
function VerticalHeader({ label, width }: { label: string; width: number }) {
	return (
		<TableCell align="center" sx={{ p: 0.5, verticalAlign: "bottom", width }}>
			<Box
				sx={{
					writingMode: "vertical-rl",
					transform: "rotate(180deg)",
					whiteSpace: "nowrap",
					mx: "auto",
				}}
			>
				{label}
			</Box>
		</TableCell>
	);
}

// Memoized: a filter-panel toggle re-renders the page but not this heavy,
// virtualized table (its `result` prop keeps the same reference until the
// loader re-runs), so the toggle stays snappy.
const PeopleTable = memo(function PeopleTable({ result }: { result: Result }) {
	const dietLabels = [...result.allergenLabels, ...result.preferenceLabels];
	const days = result.days;
	const totalCols = 6 + dietLabels.length + 1 + days.length;
	const totalWidth =
		COL.name +
		COL.memberNo +
		COL.population +
		COL.checkedIn +
		COL.datesConfirmed +
		COL.days +
		COL.other +
		(dietLabels.length + days.length) * COL.diet;
	// Keep the name column pinned while the wide matrix scrolls horizontally.
	const stickyName = {
		position: "sticky",
		left: 0,
		bgcolor: "background.paper",
		borderRight: "1px solid",
		borderRightColor: "divider",
	} as const;

	const rows = result.people;

	// Virtualize the body: only the rows near the viewport are mounted, so the
	// wide matrix stays fast no matter how many people match. Top/bottom spacer
	// rows preserve the true scroll height. Rows are a fixed ROW_HEIGHT (pinned in
	// CSS), so the size estimate is exact and no per-row measurement is needed.
	// initialRect keeps the SSR and first client render identical.
	const scrollRef = useRef<HTMLDivElement>(null);
	const virtualizer = useVirtualizer({
		count: rows.length,
		getScrollElement: () => scrollRef.current,
		estimateSize: () => ROW_HEIGHT,
		overscan: 16,
		initialRect: { width: totalWidth, height: 800 },
	});
	const items = virtualizer.getVirtualItems();
	const paddingTop = items.length ? items[0].start : 0;
	const paddingBottom = items.length
		? virtualizer.getTotalSize() - items[items.length - 1].end
		: 0;

	return (
		<Paper
			variant="outlined"
			sx={{
				flex: 1,
				minHeight: 0,
				display: "flex",
				flexDirection: "column",
			}}
		>
			<TableContainer
				ref={scrollRef}
				sx={{ flex: 1, minHeight: 0, overflow: "auto" }}
			>
				<Table
					size="small"
					stickyHeader
					sx={{
						width: totalWidth,
						minWidth: totalWidth,
						tableLayout: "fixed",
						// Vertical dividers between every column.
						"& td, & th": {
							borderRight: "1px solid",
							borderRightColor: "divider",
						},
						"& td:last-of-type, & th:last-of-type": { borderRight: 0 },
						// Pin every body row to a fixed height. This makes the
						// virtualizer's fixed size estimate exact (no drift/blank rows)
						// WITHOUT measureElement, so we avoid a ResizeObserver per row and
						// the measurement-triggered re-renders — both of which generate
						// churn that the cycle collector then has to clean up.
						"& tbody tr": { height: ROW_HEIGHT },
						// Body cells are plain <td> styled once here via classes, not
						// per-cell `sx`. Per-cell sx re-runs emotion's styleFunctionSx +
						// serializeStyles for every cell on every render; with a wide
						// matrix that's thousands of serializations per keystroke (the
						// dominant cost in the profiled toggle lag).
						"& tbody td": {
							padding: "6px 12px",
							fontSize: "0.875rem",
							lineHeight: 1.43,
							borderBottom: "1px solid",
							borderBottomColor: "divider",
							verticalAlign: "middle",
							overflow: "hidden",
						},
						"& tbody td.num": { textAlign: "right" },
						"& tbody td.center": { textAlign: "center", padding: "6px 4px" },
						"& tbody td.yes": {
							textAlign: "center",
							padding: "6px 4px",
							color: "success.main",
							fontWeight: 700,
						},
						"& tbody td.clip": {
							whiteSpace: "nowrap",
							textOverflow: "ellipsis",
						},
						"& tbody td.name": {
							position: "sticky",
							left: 0,
							zIndex: 1,
							bgcolor: "background.paper",
						},
						"& tbody td.consent": {
							color: "text.secondary",
							fontStyle: "italic",
						},
					}}
				>
					<TableHead>
						<TableRow>
							<TableCell
								sx={{
									...stickyName,
									verticalAlign: "bottom",
									zIndex: 3,
									width: COL.name,
								}}
							>
								Namn
							</TableCell>
							<TableCell
								align="right"
								sx={{ verticalAlign: "bottom", width: COL.memberNo }}
							>
								Medlemsnr
							</TableCell>
							<TableCell
								sx={{ verticalAlign: "bottom", width: COL.population }}
							>
								Deltagartyp
							</TableCell>
							<TableCell
								align="center"
								sx={{ verticalAlign: "bottom", width: COL.checkedIn }}
							>
								Incheckad
							</TableCell>
							<VerticalHeader
								label="Datum bekräftat"
								width={COL.datesConfirmed}
							/>
							<TableCell
								align="right"
								sx={{ verticalAlign: "bottom", width: COL.days }}
							>
								Dagar
							</TableCell>
							{dietLabels.map((label) => (
								<VerticalHeader key={label} label={label} width={COL.diet} />
							))}
							<TableCell sx={{ verticalAlign: "bottom", width: COL.other }}>
								Övrigt
							</TableCell>
							{days.map((d) => (
								<VerticalHeader key={d} label={dayLabel(d)} width={COL.day} />
							))}
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.length === 0 ? (
							<TableRow>
								<TableCell colSpan={totalCols}>
									<Typography
										variant="body2"
										color="text.secondary"
										sx={{ py: 2, textAlign: "center" }}
									>
										Inga personer matchar filtren.
									</Typography>
								</TableCell>
							</TableRow>
						) : (
							<>
								{paddingTop > 0 && (
									<tr style={{ height: paddingTop }}>
										<td colSpan={totalCols} style={{ padding: 0, border: 0 }} />
									</tr>
								)}
								{items.map((vi) => {
									const p = rows[vi.index];
									const has = new Set([...p.allergens, ...p.preferences]);
									const present = new Set(p.presentDays);
									return (
										<tr key={`${p.population}-${p.memberNo}-${p.name}`}>
											<td className="name clip" title={p.name}>
												{p.name}
											</td>
											<td className="num">{p.memberNo ?? ""}</td>
											<td className="clip">{p.populationLabel}</td>
											<td className="center">
												<Chip
													size="small"
													label={p.checkedIn ? "Ja" : "Nej"}
													color={p.checkedIn ? "success" : "default"}
													variant={p.checkedIn ? "filled" : "outlined"}
												/>
											</td>
											<td className="yes">{p.datesConfirmed ? "Ja" : ""}</td>
											<td className="num">{p.presentDays.length}</td>
											{p.consentMissing ? (
												<td
													className="clip consent"
													colSpan={dietLabels.length + 1}
												>
													Samtycke till kostinformation saknas
												</td>
											) : (
												<>
													{dietLabels.map((label) => (
														<td key={label} className="yes">
															{has.has(label) ? "Ja" : ""}
														</td>
													))}
													<td className="clip" title={p.other}>
														{p.other}
													</td>
												</>
											)}
											{days.map((d) => (
												<td key={d} className="yes">
													{present.has(d) ? "Ja" : ""}
												</td>
											))}
										</tr>
									);
								})}
								{paddingBottom > 0 && (
									<tr style={{ height: paddingBottom }}>
										<td colSpan={totalCols} style={{ padding: 0, border: 0 }} />
									</tr>
								)}
							</>
						)}
					</TableBody>
				</Table>
			</TableContainer>
		</Paper>
	);
});

function SummaryView({ result }: { result: Result }) {
	const { aggregates } = result;
	const maxCount = Math.max(
		1,
		...aggregates.headcountPerDay.map((d) => d.count),
	);

	return (
		<Stack spacing={3}>
			<Box>
				<Typography variant="h6" gutterBottom>
					Antal närvarande per dag
				</Typography>
				<Paper variant="outlined">
					<Table size="small">
						<TableBody>
							{aggregates.headcountPerDay.map((d) => (
								<TableRow key={d.date}>
									<TableCell sx={{ width: 130 }}>{d.date}</TableCell>
									<TableCell sx={{ width: 60 }} align="right">
										{d.count}
									</TableCell>
									<TableCell>
										<Box
											sx={{
												height: 14,
												borderRadius: 1,
												bgcolor: "primary.main",
												width: `${(d.count / maxCount) * 100}%`,
											}}
										/>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Paper>
			</Box>

			<Stack direction={{ xs: "column", md: "row" }} spacing={3}>
				<CountTable
					title={`Allergier (${aggregates.scopeLabel})`}
					counts={aggregates.allergenCounts}
				/>
				<CountTable
					title={`Preferenser (${aggregates.scopeLabel})`}
					counts={aggregates.preferenceCounts}
				/>
			</Stack>
		</Stack>
	);
}

function CountTable({
	title,
	counts,
}: {
	title: string;
	counts: { label: string; count: number }[];
}) {
	return (
		<Box flex={1}>
			<Typography variant="h6" gutterBottom>
				{title}
			</Typography>
			<TableContainer component={Paper} variant="outlined">
				<Table size="small">
					<TableBody>
						{counts.map((c) => (
							<TableRow key={c.label}>
								<TableCell>{c.label}</TableCell>
								<TableCell align="right" sx={{ width: 80 }}>
									{c.count}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Box>
	);
}
