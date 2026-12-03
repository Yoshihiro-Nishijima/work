import CssBaseline from "@mui/material/CssBaseline";
import { LicenseInfo } from "@mui/x-license-pro";

import { MUIX_LICENSE_KEY } from "./config";
import { AppRoutes } from "./routes";

export function App(): JSX.Element {
	LicenseInfo.setLicenseKey(MUIX_LICENSE_KEY);
	return (
		<>
			<CssBaseline />
			<AppRoutes />
		</>
	);
}
