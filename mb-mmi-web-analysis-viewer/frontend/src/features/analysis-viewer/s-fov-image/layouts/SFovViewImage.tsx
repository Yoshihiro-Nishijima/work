// SFOV View SFOV表示エリア管理

import { Stack } from "@mui/material";
import { useAnalysisMfovnoForSEMImage } from "~/features/analysis-viewer/map-data/hooks/useMfovnoForSEMImage";
import { useAnalysisSfovnoForSEMImage } from "~/features/analysis-viewer/map-data/hooks/useSfovnoForSEMImage";
import { SFovView } from "../components/SFovView";
import { SFovViewToolBar } from "../components/SFovViewToolBar";

export const SFovViewImage = (): JSX.Element => {
	const { mfovnoForSEMImage } = useAnalysisMfovnoForSEMImage();
	const { sfovnoForSEMImage } = useAnalysisSfovnoForSEMImage();

	return (
		<Stack sx={{ border: 1, height: "100%", bgcolor: "white" }}>
			<SFovViewToolBar />
			<Stack height="calc(100% - 100px)">
				{" "}
				{/* タイトルバー(30px)+Toolbar(70px)の高さ分引く */}
				<SFovView mfovno={mfovnoForSEMImage} sfovno={sfovnoForSEMImage} />
			</Stack>
		</Stack>
	);
};
