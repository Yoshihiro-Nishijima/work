import type { GridColDef } from "@mui/x-data-grid-pro";
import { atom, useAtom } from "jotai";
import { atomFamily } from "jotai/utils";
import { useMemo } from "react";

/**
 * DataGridのカラム順序を管理する共通フック
 *
 * @param columns - DataGridのカラム定義配列
 * @param atomKey - Atomを識別するためのユニークキー（複数のDataGridで独立した状態を管理するため）
 * @returns カラム順序管理に必要な値とハンドラ
 */

// キー(DataGrid名)ごとのカラム順序を管理
const columnOrderAtomFamily = atomFamily((_key: string) => atom<string[]>([]));

interface UseDataGridColumnOrderResult {
	orderedColumns: GridColDef[];
	handleColumnOrderChange: (params: {
		column: { field: string };
		targetIndex: number;
		oldIndex: number;
	}) => void;
	columnOrderModel: string[];
	setColumnOrderModel: (model: string[]) => void;
}

export const useDataGridColumnOrder = (
	columns: GridColDef[],
	atomKey: string,
): UseDataGridColumnOrderResult => {
	const [columnOrderModel, setColumnOrderModel] = useAtom(
		columnOrderAtomFamily(atomKey),
	);

	/**
	 * カラム順序変更ハンドラ
	 * DataGridのカラムがドラッグ&ドロップで並び替えられたときに呼ばれる
	 */
	const handleColumnOrderChange = (params: {
		column: { field: string };
		targetIndex: number;
		oldIndex: number;
	}): void => {
		// 現在の順序を取得（未設定の場合はcolumnsの元の順序を使用）
		const currentOrder =
			columnOrderModel.length > 0
				? columnOrderModel
				: columns.map((col) => col.field);

		// 新しい順序配列を作成
		const newOrder = [...currentOrder];
		// 移動元からカラムを削除
		const [movedColumn] = newOrder.splice(params.oldIndex, 1);
		// 移動先にカラムを挿入
		newOrder.splice(params.targetIndex, 0, movedColumn);

		// 新しい順序をアトムに保存
		setColumnOrderModel(newOrder);
	};

	/**
	 * カラム順序モデルに基づいてカラム配列を並び替える
	 * columnsまたはcolumnOrderModelが変更されたときに再計算される
	 */
	const orderedColumns = useMemo(() => {
		// カラム順序が未設定の場合は元の配列をそのまま返す
		if (columnOrderModel.length === 0) {
			return columns;
		}

		// フィールド名からカラム定義を検索するためのMap
		const columnMap = new Map(columns.map((col) => [col.field, col]));
		const ordered: GridColDef[] = [];

		// カラム順序モデルに従ってカラムを追加
		for (const field of columnOrderModel) {
			const col = columnMap.get(field);
			if (col != null) {
				ordered.push(col);
			}
		}

		// カラム順序モデルに含まれていないカラムを末尾に追加
		// （カラム定義が動的に変更された場合に対応）
		for (const col of columns) {
			if (!columnOrderModel.includes(col.field)) {
				ordered.push(col);
			}
		}

		return ordered;
	}, [columnOrderModel, columns]);

	return {
		orderedColumns,
		handleColumnOrderChange,
		columnOrderModel,
		setColumnOrderModel,
	};
};
