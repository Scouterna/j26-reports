import { Box, Container, Typography } from "@mui/material";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import type { AppUser } from "#/lib/auth";
import { UserContext } from "#/lib/user-context";
import { getUser } from "#/server/auth";

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: async () => {
		// This is an internal tool — a valid, logged-in user is required.
		const user = await getUser();
		return { user };
	},
	component: AuthenticatedLayout,
});

function NotAuthenticated() {
	return (
		<Box
			display="flex"
			flexDirection="column"
			alignItems="center"
			justifyContent="center"
			minHeight="100vh"
			gap={2}
		>
			<Typography variant="h4" component="h1">
				Inloggning krävs
			</Typography>
			<Typography variant="body1" color="text.secondary">
				Du måste vara inloggad för att se rapporterna.
			</Typography>
		</Box>
	);
}

function AuthenticatedLayout() {
	const { user } = Route.useRouteContext();

	if (!user) {
		return <NotAuthenticated />;
	}

	return (
		<UserContext.Provider value={user as AppUser}>
			<Container
				maxWidth="lg"
				sx={{
					py: 2,
					height: "100dvh",
					display: "flex",
					flexDirection: "column",
					minHeight: 0,
				}}
			>
				<Outlet />
			</Container>
		</UserContext.Provider>
	);
}
