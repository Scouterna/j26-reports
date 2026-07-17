import {
	Chip,
	FormControlLabel,
	Paper,
	Stack,
	Switch,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PendingReport } from "#/lib/pending";
import { useAppBarTitle } from "#/lib/use-app-bar-title";
import { getStaffRoster } from "#/reports/staff-roster/report";

interface RosterSearch {
	onlyCheckedIn: boolean;
}

export const Route = createFileRoute("/_authenticated/reports/staff-roster")({
	validateSearch: (search: Record<string, unknown>): RosterSearch => ({
		onlyCheckedIn:
			search.onlyCheckedIn === true || search.onlyCheckedIn === "true",
	}),
	loaderDeps: ({ search }) => ({ onlyCheckedIn: search.onlyCheckedIn }),
	loader: ({ deps }) =>
		getStaffRoster({ data: { onlyCheckedIn: deps.onlyCheckedIn } }),
	pendingComponent: PendingReport,
	component: StaffRosterPage,
});

function StaffRosterPage() {
	useAppBarTitle("Personalöversikt");

	const { rows, total } = Route.useLoaderData();
	const { onlyCheckedIn } = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });

	return (
		<Stack spacing={2}>
			<Typography variant="h4" component="h1">
				Personalöversikt
			</Typography>

			<Stack
				direction="row"
				alignItems="center"
				justifyContent="space-between"
				flexWrap="wrap"
			>
				<FormControlLabel
					control={
						<Switch
							checked={onlyCheckedIn}
							onChange={(e) =>
								navigate({ search: { onlyCheckedIn: e.target.checked } })
							}
						/>
					}
					label="Endast incheckade"
				/>
				<Typography variant="body2" color="text.secondary">
					{total} personer
				</Typography>
			</Stack>

			<TableContainer component={Paper} variant="outlined">
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell>Namn</TableCell>
							<TableCell>Projekt</TableCell>
							<TableCell>Avgift/roll</TableCell>
							<TableCell>Incheckad</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((person) => (
							<TableRow key={`${person.sourceProject}-${person.memberNo}`}>
								<TableCell>{person.name}</TableCell>
								<TableCell>{person.sourceProject}</TableCell>
								<TableCell>{person.fee}</TableCell>
								<TableCell>
									<Chip
										size="small"
										label={person.checkedIn ? "Ja" : "Nej"}
										color={person.checkedIn ? "success" : "default"}
										variant={person.checkedIn ? "filled" : "outlined"}
									/>
								</TableCell>
							</TableRow>
						))}
						{rows.length === 0 && (
							<TableRow>
								<TableCell colSpan={4}>
									<Typography
										variant="body2"
										color="text.secondary"
										sx={{ py: 2, textAlign: "center" }}
									>
										Inga personer att visa.
									</Typography>
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</TableContainer>
		</Stack>
	);
}
