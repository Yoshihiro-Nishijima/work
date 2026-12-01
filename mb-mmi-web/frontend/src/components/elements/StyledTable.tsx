/**
 * StyledTable用コンポーネント
 */

import {
	Box,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableRow,
	styled,
} from "@mui/material";

export interface StyledTableInfo {
	item: string;
	value: string | number;
}

/**
 * StyledTableRow用コンポーネント
 */
const StyledTableRow = styled(TableRow)(({ theme }) => ({
	"&:last-child td, &:last-child th": {
		border: 0,
	},
}));

interface generateStyledTableCellProps {
	height: number;
	padding: string;
	fontSize: string;
}

/**
 * StyledTableCell生成
 * @param props
 */
const generateStyledTableCell = (prop: generateStyledTableCellProps) =>
	styled(TableCell)(() => {
		return {
			height: prop.height,
			padding: prop.padding,
			fontSize: prop.fontSize,
		};
	});

interface StyledTableProp {
	dataList: StyledTableInfo[];
	rowHeight?: number;
	// padding、fontSizeは、CSSルールに従い設定すること
	padding?: string;
	fontSize?: string;
}

/**
 * StyledTableコンポーネント
 * @param props
 */
export const StyledTable = ({
	dataList,
	rowHeight = 20,
	padding = "6px 16px",
	fontSize = "0.75rem",
}: StyledTableProp): JSX.Element => {
	const StyledTableCell = generateStyledTableCell({
		height: rowHeight,
		padding,
		fontSize,
	});
	return (
		<Box
			sx={{
				width: "100%",
				maxWidth: "100%",
			}}
		>
			<TableContainer
				component={Paper}
				sx={{
					overflow: "visible",
					border: "none",
					boxShadow: "none",
				}}
			>
				<Table
					sx={{
						width: "max-content",
						minWidth: "100%",
					}}
				>
					<TableBody>
						{dataList.map((dataInfo) => (
							<StyledTableRow key={dataInfo.item}>
								<StyledTableCell
									sx={{
										whiteSpace: "nowrap",
									}}
								>
									{dataInfo.item}
								</StyledTableCell>
								<StyledTableCell
									sx={{
										whiteSpace: "nowrap",
									}}
								>
									{dataInfo.value}
								</StyledTableCell>
							</StyledTableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Box>
	);
};
