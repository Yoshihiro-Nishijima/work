import { ky } from "lib/ky";

import type { ResultArea } from "~/features/map/types";

export const getMps = async (
	resultName: string,
	signal: AbortSignal,
	): Promise<ResultArea[]> => {
	return await ky
		.get(`results/${resultName}/areas`, { signal })
		.json<ResultArea[]>();
};
