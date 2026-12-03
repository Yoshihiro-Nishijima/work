import CheckIcon from "@mui/icons-material/Check";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import SortIcon from "@mui/icons-material/Sort";
import {
	Button,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
} from "@mui/material";
import type { GridColDef, GridLocaleText } from "@mui/x-data-grid-pro";
import { type MouseEvent, useCallback, useState } from "react";
import type { Sort } from "~/components/types/DataGridTypes";
import { TOOLTIP_TEXT } from "./WithSortableHeaderTooltip";

interface SortableColumn {
	field: string;
	headerName: string;
	direction: "asc" | "desc";
}
interface SortButtonProp {
	columns: GridColDef[];
	sort: Sort[];
	setSort: (sort: Sort[]) => void;
}
interface ListCheckIconProps {
	sort: Sort[];
	item: SortableColumn;
}

const ListCheckIcon = (props: ListCheckIconProps): JSX.Element => {
	const { sort, item } = props;
	const isSortApplied = sort.some(
		(sortItem) =>
			item.field === sortItem.field && item.direction === sortItem.direction,
	);

	return (
		<ListItemIcon>
			{isSortApplied && <CheckIcon key={item.field} fontSize="small" />}
		</ListItemIcon>
	);
};

/**
 * ソートツールチップのロケール定義
 * SortButton とは直接関係ないが同時に使用するのでここで定義しておく
 */
export const sortToolTipText: Partial<GridLocaleText> = {
	columnHeaderSortIconLabel: TOOLTIP_TEXT,
};

export const SortButton = (prop: SortButtonProp): JSX.Element => {
	const [anchorEl, setAnchorEl] = useState<undefined | HTMLElement>(undefined);
	const isOpen = Boolean(anchorEl);
	const { columns, sort, setSort } = prop;

	const makeSortItemList: (columns: GridColDef[]) => SortableColumn[] =
		useCallback((columns: GridColDef[]) => {
			return columns
				.filter((item) => item.sortable ?? true)
				.flatMap((item) => {
					return [
						{
							headerName: item.headerName ?? "",
							field: item.field,
							direction: "desc",
						},
						{
							headerName: item.headerName ?? "",
							field: item.field,
							direction: "asc",
						},
					] as SortableColumn[];
				});
		}, []);

	const setSortByButtonOperateSortData: (item: SortableColumn) => void =
		useCallback(
			(item: SortableColumn) => {
				const newSort: Sort = {
					field: item.field,
					direction: item.direction === "asc" ? "asc" : "desc",
				};
				const existingSort = sort.find(
					(sortItem) => sortItem.field === newSort.field,
				);

				if (existingSort == null) {
					// 同じフィールドが存在しない場合は追加
					setSort([...sort, newSort]);
				} else if (existingSort.direction === newSort.direction) {
					// 同じ条件が既に存在している場合は削除
					setSort(sort.filter((sortItem) => sortItem.field !== newSort.field));
				} else {
					// 同じフィールドで異なる方向の条件が存在している場合は更新
					setSort(
						sort.map((sortItem) =>
							sortItem.field === newSort.field ? newSort : sortItem,
						),
					);
				}
			},
			[sort, setSort],
		);

	const sortItemList = makeSortItemList(columns);

	const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
		setAnchorEl(event.currentTarget);
	};
	const handleClose = (): void => {
		setAnchorEl(undefined);
	};

	const handleItemClick = (item: SortableColumn): void => {
		setSortByButtonOperateSortData(item);
		setAnchorEl(undefined);
	};

	const buttonLabel = (() => {
		const title =
			sortItemList.find(
				(item) => sort[0] != null && sort[0].field === item.field,
			)?.headerName ?? "";
		const ellipsis = sort.length > 1 ? "..." : "";
		return `Sort By:${title}${ellipsis}`;
	})();

	return (
		<div style={{ display: "flex", alignItems: "center" }}>
			<Button
				onClick={handleClick}
				variant="text"
				startIcon={
					<SortIcon
						fontSize="small"
						style={{
							transform:
								sort[0] != null && sort[0].direction === "asc"
									? "rotate(180deg)"
									: "rotate(0deg)",
						}}
					/>
				}
				endIcon={<KeyboardArrowDownIcon />}
			>
				{buttonLabel}
			</Button>
			<Menu anchorEl={anchorEl} open={isOpen} onClose={handleClose}>
				{sortItemList.map((item, index) => (
					<MenuItem
						key={`${item.field}-${item.direction}`}
						onClick={() => {
							handleItemClick(item);
						}}
					>
						<ListItemIcon>
							<SortIcon
								fontSize="small"
								style={{
									transform:
										index % 2 === 0 ? "rotate(0deg)" : "rotate(180deg)",
								}}
							/>
						</ListItemIcon>
						<ListItemText>{`${item.headerName} ${item.direction === "asc" ? "Asc" : "Desc"}`}</ListItemText>
						<ListCheckIcon sort={sort} item={item} />
					</MenuItem>
				))}
			</Menu>
		</div>
	);
};
