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
import { PERIOD_RANGES, type PopulationKind } from "#/reports/shared/camp";
import { exportStaffPresence } from "#/reports/staff-presence/export";
import {
	getStaffPresenceReport,
	type StaffPresenceFilters,
	type StaffPresenceResult,
} from "#/reports/staff-presence/report";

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

export const Route = createFileRoute("/_authenticated/reports/staff-presence")({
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
		// The per-day summary is the headline number for planning, so it leads.
		tab: s.tab === "people" ? "people" : "summary",
	}),
	// UI guard only; the server fns enforce the role themselves.
	beforeLoad: ({ context }) => guardReport(context.user, "staff-presence"),
	loaderDeps: ({ search }) => ({
		onlyCheckedIn: search.onlyCheckedIn,
		populations: search.populations,
		dayFrom: search.dayFrom,
		dayTo: search.dayTo,
		staffDatesConfirmed: search.staffDatesConfirmed,
	}),
	loader: ({ deps }) => getStaffPresenceReport({ data: deps }),
	pendingComponent: PendingReport,
	component: StaffPresencePage,
});

function StaffPresencePage() {
	useAppBarTitle("Närvaro per dag");
	const result = Route.useLoaderData();
	const search = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const router = useRouter();

	const [refreshing, setRefreshing] = useState(false);
	const [filtersOpen, setFiltersOpen] = useState(true);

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

	const filters: StaffPresenceFilters = {
		onlyCheckedIn: search.onlyCheckedIn,
		populations: search.populations,
		dayFrom: search.dayFrom,
		dayTo: search.dayTo,
		staffDatesConfirmed: search.staffDatesConfirmed,
	};

	async function download(format: "csv" | "xlsx") {
		const file = await exportStaffPresence({ data: { filters, format } });
		const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
		const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
		const a = document.createElement("a");
		a.href = url;
		// Local-time stamp, e.g. narvaro_2026-07-29_23:12.csv
		a.download = `narvaro_${dayjs().format("YYYY-MM-DD_HH:mm")}.${format}`;
		a.click();
		URL.revokeObjectURL(url);
	}

	const activePeriod = PERIOD_RANGES.find(
		(p) => p.from === search.dayFrom && p.to === search.dayTo,
	);

	return (
		<Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
				sx={{ borderBottom: 1, borderColor: "divider" }}
			>
				<Tabs value={search.tab} onChange={(_, v) => patch({ tab: v })}>
					<Tab label="Per dag" value="summary" />
					<Tab label="Personer" value="people" />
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
						onClick={() => void download("csv")}
					>
						CSV
					</Button>
					<Button
						size="small"
						variant="outlined"
						startIcon={<DownloadIcon />}
						onClick={() => void download("xlsx")}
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
						{result.people.length} personer i {result.scopeLabel} ·{" "}
						{result.personDays} persondagar
						{result.peak
							? ` · max ${result.peak.total} den ${result.peak.date}`
							: ""}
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
							{/* Period presets — the common case is "show me one period". */}
							<Stack direction="row" spacing={1}>
								{PERIOD_RANGES.map((period) => (
									<Chip
										key={period.key}
										label={period.label}
										size="small"
										color={
											activePeriod?.key === period.key ? "primary" : "default"
										}
										variant={
											activePeriod?.key === period.key ? "filled" : "outlined"
										}
										onClick={() =>
											activePeriod?.key === period.key
												? patch({ dayFrom: undefined, dayTo: undefined })
												: patch({ dayFrom: period.from, dayTo: period.to })
										}
									/>
								))}
							</Stack>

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

							<FormControlLabel
								control={
									<Switch
										checked={search.onlyCheckedIn}
										onChange={(e) => patch({ onlyCheckedIn: e.target.checked })}
									/>
								}
								label="Endast incheckade"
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
				sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
			>
				{search.tab === "people" ? (
					<PeopleTable result={result} />
				) : (
					<Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
						<PerDayView result={result} />
					</Box>
				)}
			</Box>
		</Stack>
	);
}

type Result = StaffPresenceResult;

/** ISO "2026-07-11" -> "11/7". */
function dayLabel(iso: string): string {
	const [, m, d] = iso.split("-");
	return `${Number(d)}/${Number(m)}`;
}

// Fixed body-row height, enforced in CSS (`& tbody tr`) and used as the exact
// virtualizer size — no per-row measurement needed.
const ROW_HEIGHT = 41;

// Fixed column widths — see the dietary report for why virtualization forces a
// fixed table layout (widths must not depend on the mounted rows).
const COL = {
	name: 220,
	memberNo: 100,
	population: 150,
	checkedIn: 96,
	datesConfirmed: 40,
	days: 64,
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

// Memoized so toggling a filter panel doesn't re-render the virtualized matrix.
const PeopleTable = memo(function PeopleTable({ result }: { result: Result }) {
	const days = result.days;
	const totalCols = 6 + days.length;
	const totalWidth =
		COL.name +
		COL.memberNo +
		COL.population +
		COL.checkedIn +
		COL.datesConfirmed +
		COL.days +
		days.length * COL.day;
	// Keep the name column pinned while the day matrix scrolls horizontally.
	const stickyName = {
		position: "sticky",
		left: 0,
		bgcolor: "background.paper",
		borderRight: "1px solid",
		borderRightColor: "divider",
	} as const;

	const rows = result.people;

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
			sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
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
						"& td, & th": {
							borderRight: "1px solid",
							borderRightColor: "divider",
						},
						"& td:last-of-type, & th:last-of-type": { borderRight: 0 },
						// Fixed row height keeps the virtualizer's size estimate exact
						// without measureElement (no ResizeObserver churn per row).
						"& tbody tr": { height: ROW_HEIGHT },
						// Body cells are plain <td> styled once here via classes rather
						// than per-cell `sx` — see the dietary report for the profiling
						// rationale.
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

function PerDayView({ result }: { result: Result }) {
	const pops = result.populations;
	const maxCount = Math.max(1, ...result.headcountPerDay.map((d) => d.total));

	return (
		<Stack spacing={2}>
			<Typography variant="h6">
				Antal närvarande per dag ({result.scopeLabel})
			</Typography>
			<TableContainer component={Paper} variant="outlined">
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell sx={{ width: 130 }}>Dag</TableCell>
							<TableCell align="right" sx={{ width: 80 }}>
								Totalt
							</TableCell>
							{pops.map((p) => (
								<TableCell key={p.key} align="right" sx={{ width: 130 }}>
									{p.label}
								</TableCell>
							))}
							<TableCell />
						</TableRow>
					</TableHead>
					<TableBody>
						{result.headcountPerDay.map((d) => (
							<TableRow key={d.date}>
								<TableCell>{d.date}</TableCell>
								<TableCell align="right" sx={{ fontWeight: 700 }}>
									{d.total}
								</TableCell>
								{pops.map((p) => (
									<TableCell key={p.key} align="right">
										{d.byPopulation[p.key]}
									</TableCell>
								))}
								<TableCell>
									<Box
										sx={{
											height: 14,
											borderRadius: 1,
											bgcolor: "primary.main",
											width: `${(d.total / maxCount) * 100}%`,
										}}
									/>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Stack>
	);
}
