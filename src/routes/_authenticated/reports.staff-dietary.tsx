import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
	Box,
	Button,
	Checkbox,
	Chip,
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
	TablePagination,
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
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { BASE } from "#/lib/base";
import { PendingReport } from "#/lib/pending";
import { useAppBarTitle } from "#/lib/use-app-bar-title";
import type { PopulationKind } from "#/reports/staff-dietary/constants";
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
		<Stack spacing={2}>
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
			>
				<Typography variant="h4" component="h1">
					Kostrapport funktionärer
				</Typography>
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
						disabled={refreshing}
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

			<Paper variant="outlined" sx={{ p: 2 }}>
				<LocalizationProvider dateAdapter={AdapterDayjs}>
					<Stack direction="row" flexWrap="wrap" gap={2} alignItems="center">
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
												result.populations.find((p) => p.key === k)?.label ?? k,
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
												result.populations.find((p) => p.key === k)?.label ?? k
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

						<Typography
							variant="body2"
							color="text.secondary"
							sx={{ ml: "auto" }}
						>
							{result.people.length} av {result.totalBeforeFilters}
						</Typography>
					</Stack>
				</LocalizationProvider>
			</Paper>

			<Tabs
				value={search.tab}
				onChange={(_, v) => patch({ tab: v })}
				sx={{ borderBottom: 1, borderColor: "divider" }}
			>
				<Tab label="Personer" value="people" />
				<Tab label="Sammanställning" value="summary" />
			</Tabs>

			{search.tab === "people" ? (
				<PeopleTable result={result} />
			) : (
				<SummaryView result={result} />
			)}
		</Stack>
	);
}

type Result = StaffDietaryResult;

/** ISO "2026-07-11" -> "11/7". */
function dayLabel(iso: string): string {
	const [, m, d] = iso.split("-");
	return `${Number(d)}/${Number(m)}`;
}

/** Header cell whose label reads bottom-to-top, bottom-aligned. */
function VerticalHeader({ label }: { label: string }) {
	return (
		<TableCell align="center" sx={{ p: 0.5, verticalAlign: "bottom" }}>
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

function PeopleTable({ result }: { result: Result }) {
	const [page, setPage] = useState(0);
	const rowsPerPage = 50;
	const dietLabels = [...result.allergenLabels, ...result.preferenceLabels];
	const days = result.days;
	const totalCols = 6 + dietLabels.length + 1 + days.length;
	const yes = { color: "success.main", fontWeight: 700 } as const;
	// Keep the name column pinned while the wide matrix scrolls horizontally.
	const stickyName = {
		position: "sticky",
		left: 0,
		bgcolor: "background.paper",
		borderRight: "1px solid",
		borderRightColor: "divider",
	} as const;

	// Reset to first page whenever the filtered set changes.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reset on data change
	useEffect(() => setPage(0), [result]);

	const rows = result.people.slice(
		page * rowsPerPage,
		page * rowsPerPage + rowsPerPage,
	);

	return (
		<Paper variant="outlined">
			<TableContainer>
				<Table size="small" stickyHeader sx={{ minWidth: 900 }}>
					<TableHead>
						<TableRow>
							<TableCell
								sx={{ ...stickyName, verticalAlign: "bottom", zIndex: 3 }}
							>
								Namn
							</TableCell>
							<TableCell align="right" sx={{ verticalAlign: "bottom" }}>
								Medlemsnr
							</TableCell>
							<TableCell sx={{ verticalAlign: "bottom" }}>
								Deltagartyp
							</TableCell>
							<TableCell align="center" sx={{ verticalAlign: "bottom" }}>
								Incheckad
							</TableCell>
							<VerticalHeader label="Datum bekräftat" />
							<TableCell align="right" sx={{ verticalAlign: "bottom" }}>
								Dagar
							</TableCell>
							{dietLabels.map((label) => (
								<VerticalHeader key={label} label={label} />
							))}
							<TableCell sx={{ verticalAlign: "bottom" }}>Övrigt</TableCell>
							{days.map((d) => (
								<VerticalHeader key={d} label={dayLabel(d)} />
							))}
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((p) => {
							const has = new Set([...p.allergens, ...p.preferences]);
							const present = new Set(p.presentDays);
							return (
								<TableRow key={`${p.population}-${p.memberNo}-${p.name}`}>
									<TableCell
										sx={{ ...stickyName, whiteSpace: "nowrap", zIndex: 1 }}
									>
										{p.name}
									</TableCell>
									<TableCell align="right">{p.memberNo ?? ""}</TableCell>
									<TableCell sx={{ whiteSpace: "nowrap" }}>
										{p.populationLabel}
									</TableCell>
									<TableCell align="center">
										<Chip
											size="small"
											label={p.checkedIn ? "Ja" : "Nej"}
											color={p.checkedIn ? "success" : "default"}
											variant={p.checkedIn ? "filled" : "outlined"}
										/>
									</TableCell>
									<TableCell align="center" sx={yes}>
										{p.datesConfirmed ? "Ja" : ""}
									</TableCell>
									<TableCell align="right">{p.presentDays.length}</TableCell>
									{p.consentMissing ? (
										<TableCell colSpan={dietLabels.length + 1}>
											<Typography
												variant="body2"
												color="text.secondary"
												fontStyle="italic"
											>
												Samtycke till kostinformation saknas
											</Typography>
										</TableCell>
									) : (
										<>
											{dietLabels.map((label) => (
												<TableCell key={label} align="center" sx={yes}>
													{has.has(label) ? "Ja" : ""}
												</TableCell>
											))}
											<TableCell sx={{ minWidth: 200 }}>{p.other}</TableCell>
										</>
									)}
									{days.map((d) => (
										<TableCell key={d} align="center" sx={yes}>
											{present.has(d) ? "Ja" : ""}
										</TableCell>
									))}
								</TableRow>
							);
						})}
						{result.people.length === 0 && (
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
						)}
					</TableBody>
				</Table>
			</TableContainer>
			<TablePagination
				component="div"
				count={result.people.length}
				page={page}
				onPageChange={(_, p) => setPage(p)}
				rowsPerPage={rowsPerPage}
				rowsPerPageOptions={[rowsPerPage]}
			/>
		</Paper>
	);
}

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
