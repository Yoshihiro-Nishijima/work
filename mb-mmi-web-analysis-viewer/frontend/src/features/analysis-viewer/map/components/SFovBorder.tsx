import { Container, Graphics } from "@pixi/react";

import { useAnalysisSFovThumbnailDrawInfo } from "../hooks/useSFovThumbnailDrawInfo";
import { useAnalysisSfovBorderDisplay } from "../hooks/useSfovBorderDisplay";

export const SFovBorder = (): JSX.Element => {
	const { sFovThumbnailDrawInfos } = useAnalysisSFovThumbnailDrawInfo();
	const { isSfovBorderDisplay } = useAnalysisSfovBorderDisplay();
	if (!isSfovBorderDisplay) return <></>;
	return (
		<Container>
			{sFovThumbnailDrawInfos.map((element) => (
				<Container key={element.imageid}>
					<Graphics
						draw={(g) => {
							g.lineStyle(0.0005, "black");
							g.drawRect(
								element.mfovImagePoints.x,
								element.mfovImagePoints.y,
								element.width,
								element.height,
							);
						}}
					/>
				</Container>
			))}
		</Container>
	);
};
