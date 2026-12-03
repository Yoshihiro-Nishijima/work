import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";

async function prepare(): Promise<ServiceWorkerRegistration | undefined> {
	if (import.meta.env.DEV) {
		const { worker } = await import("./mocks/browser");
		return await worker.start({
			// モックされていないAPIリクエストの警告抑制
			onUnhandledRequest: "bypass",
			quiet: true,
		});
	}
	await Promise.resolve();
}

void prepare().then(() => {
	ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
		<React.StrictMode>
			<App />
		</React.StrictMode>,
	);
});
