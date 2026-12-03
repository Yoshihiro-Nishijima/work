// 主にDataGridコンポーネントで利用するtype/interfaceを定義
// src/features/job-manager-info/types から徐々に移行
export interface SearchParam {
	start: number;
	limit: number;
	filter?: Filter;
	sort?: Sort[];
}

export interface SearchResults<T> {
	total?: number;
	results: T[];
}

export interface Pagination {
	pageSize: number;
	page: number;
}

export interface Sort {
	field: string;
	direction: "asc" | "desc";
}

export interface Filter {
	items: Array<{
		field: string;
		operator: string;
		value: number | string | undefined | (number | string)[];
	}>;
	logicOperator?: "and" | "or";
}
