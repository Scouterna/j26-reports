import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DescriptionIcon from "@mui/icons-material/Description";
import {
	Alert,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Paper,
	Typography,
} from "@mui/material";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	REPORTS,
	type ReportSlug,
	readableReports,
	roleForReport,
} from "#/lib/reports";
import { useAppBarTitle } from "#/lib/use-app-bar-title";
import { useUser } from "#/lib/user-context";

interface Search {
	/** Set by the report route guard when access was refused. */
	denied?: ReportSlug;
}

function isSlug(x: unknown): x is ReportSlug {
	return REPORTS.some((r) => r.slug === x);
}

export const Route = createFileRoute("/_authenticated/")({
	validateSearch: (s: Record<string, unknown>): Search => ({
		denied: isSlug(s.denied) ? s.denied : undefined,
	}),
	component: ReportsIndex,
});

function ReportsIndex() {
	useAppBarTitle("Specialrapporter");
	const user = useUser();
	const { denied } = Route.useSearch();

	// Each report has its own role, so the list is per-user: you only see what
	// you may open.
	const reports = readableReports(user.roles);
	const deniedReport = denied ? REPORTS.find((r) => r.slug === denied) : null;

	return (
		<>
			<Typography variant="h4" component="h1" gutterBottom>
				Specialrapporter
			</Typography>

			{deniedReport && (
				<Alert severity="warning" sx={{ mb: 2 }}>
					Du har inte behörighet till <strong>{deniedReport.title}</strong>.
					Behörighet ges per rapport – be en administratör om rollen{" "}
					<code>{roleForReport(deniedReport.slug)}</code>.
				</Alert>
			)}

			{reports.length === 0 ? (
				<Alert severity="info">
					Du har inte behörighet till någon rapport ännu. Behörighet ges per
					rapport – kontakta en administratör.
				</Alert>
			) : (
				<Paper variant="outlined">
					<List disablePadding>
						{reports.map((report) => (
							<ListItemButton key={report.to} component={Link} to={report.to}>
								<ListItemIcon>
									<DescriptionIcon />
								</ListItemIcon>
								<ListItemText
									primary={report.title}
									secondary={report.description}
								/>
								<ChevronRightIcon color="action" />
							</ListItemButton>
						))}
					</List>
				</Paper>
			)}
		</>
	);
}
