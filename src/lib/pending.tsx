import { Box, CircularProgress, Typography } from "@mui/material";

/**
 * Shown while a report loader is running. The first cold request fetches the
 * full participants project from Scoutnet (~15s); after that the cache serves
 * instantly, so this is mostly seen once per server lifetime.
 */
export function PendingReport() {
	return (
		<Box
			display="flex"
			flexDirection="column"
			alignItems="center"
			justifyContent="center"
			gap={2}
			minHeight="40vh"
		>
			<CircularProgress />
			<Typography variant="body2" color="text.secondary">
				Hämtar data från Scoutnet…
			</Typography>
		</Box>
	);
}
