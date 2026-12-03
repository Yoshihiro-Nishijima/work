/**
 * Space用コンポーネント
 */

import Box from "@mui/material/Box";

interface SpacingProps {
	mx?: number;
	my?: number;
}

/**
 * Space用コンポーネント
 * @param props {mx: 横スペース my: 縦スペース}
 * @returns
 */
export const Spacing = (props: SpacingProps): JSX.Element => {
	return <Box sx={props} />;
};
