import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DescriptionIcon from "@mui/icons-material/Description";
import {
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Paper,
	Typography,
} from "@mui/material";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAppBarTitle } from "#/lib/use-app-bar-title";

export const Route = createFileRoute("/_authenticated/")({
	component: ReportsIndex,
});

interface ReportLink {
	title: string;
	description: string;
	to: string;
}

const REPORTS: ReportLink[] = [
	{
		title: "Kostrapport funktionärer",
		description:
			"Kostinformation per dag för funktionärer, ledarfunktionärer och medföljande barn.",
		to: "/reports/staff-dietary",
	},
	{
		title: "Personalöversikt",
		description: "Bekräftade personer per projekt, med incheckningsfilter.",
		to: "/reports/staff-roster",
	},
];

function ReportsIndex() {
	useAppBarTitle("Specialrapporter");

	return (
		<>
			<Typography variant="h4" component="h1" gutterBottom>
				Specialrapporter
			</Typography>
			<Paper variant="outlined">
				<List disablePadding>
					{REPORTS.map((report) => (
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
		</>
	);
}
