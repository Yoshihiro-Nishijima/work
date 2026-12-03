import { describe, expect, test } from "vitest";
import {
	getDeleteType,
	getDiskSizeOrDefault,
	getErrorOrDefault,
	getJobTypeOrDefault,
	getNameOrDefault,
	getProcessTimeOrDefault,
	getReExecutedForResult,
	getStatusForResult,
} from "~/features/progress-monitor/components/DeleteProgressColumnHelpers";
import type { DeleteProgressInfo } from "~/features/progress-monitor/types";

describe("DeleteProgressDataGrid カラムヘルパー関数", () => {
	// テスト用のモックデータ
	const resultRow: DeleteProgressInfo = {
		idx: 1,
		name: "result_1",
		toolData: "toolData_1",
		status: 0,
		processTime: 100,
		executionDate: 1700000000,
		reExecuted: 1,
		class: "cls",
		idw: "idw",
		idp: "idp",
		recipe: "rcp",
		port: "A",
		slotNo: 1,
		lotID: "lot",
		processID: "proc",
		jobType: "Matching",
		operator: "op",
		comment: "c1",
		imageNum: 1,
		error: "some error",
		diskSize: 1024,
		isLocked: 0,
		deleteStatus: "Queued",
		deleteError: undefined,
		restorable: true,
	};

	const toolDataRow: DeleteProgressInfo = {
		...resultRow,
		name: "",
		status: 0,
		processTime: 0,
		reExecuted: 0,
		jobType: "",
		error: "",
		diskSize: 0,
	};

	describe("getDeleteType", () => {
		test("name が空文字の場合 'ToolData' を返す", () => {
			expect(getDeleteType(toolDataRow)).toBe("ToolData");
		});

		test("name が存在する場合 'Result' を返す", () => {
			expect(getDeleteType(resultRow)).toBe("Result");
		});
	});

	describe("getStatusForResult", () => {
		test("name が空文字の場合 undefined を返す", () => {
			expect(getStatusForResult(toolDataRow)).toBeUndefined();
		});

		test("name が存在する場合 status を返す", () => {
			expect(getStatusForResult(resultRow)).toBe(0);
		});
	});

	describe("getJobTypeOrDefault", () => {
		test("name が空文字の場合 '-' を返す", () => {
			expect(getJobTypeOrDefault(toolDataRow)).toBe("-");
		});

		test("name が存在する場合 jobType を返す", () => {
			expect(getJobTypeOrDefault(resultRow)).toBe("Matching");
		});
	});

	describe("getProcessTimeOrDefault", () => {
		test("name が空文字の場合 '-' を返す", () => {
			expect(getProcessTimeOrDefault(toolDataRow)).toBe("-");
		});

		test("name が存在する場合 processTime を返す", () => {
			expect(getProcessTimeOrDefault(resultRow)).toBe(100);
		});

		test("name が存在し processTime がnullの場合 null を返す", () => {
			expect(
				getProcessTimeOrDefault({ ...resultRow, processTime: null }),
			).toBeNull();
		});
	});

	describe("getReExecutedForResult", () => {
		test("name が空文字の場合 undefined を返す", () => {
			expect(getReExecutedForResult(toolDataRow)).toBeUndefined();
		});

		test("name が存在する場合 reExecuted を返す", () => {
			expect(getReExecutedForResult(resultRow)).toBe(1);
		});
	});

	describe("getErrorOrDefault", () => {
		test("name が空文字の場合 '-' を返す", () => {
			expect(getErrorOrDefault(toolDataRow)).toBe("-");
		});

		test("name が存在する場合 error を返す", () => {
			expect(getErrorOrDefault(resultRow)).toBe("some error");
		});
	});

	describe("getNameOrDefault", () => {
		test("name が空文字の場合 '-' を返す", () => {
			expect(getNameOrDefault(toolDataRow)).toBe("-");
		});

		test("name が存在する場合 name を返す", () => {
			expect(getNameOrDefault(resultRow)).toBe("result_1");
		});
	});

	describe("getDiskSizeOrDefault", () => {
		test("name が空文字の場合 '-' を返す", () => {
			expect(getDiskSizeOrDefault(toolDataRow)).toBe("-");
		});

		test("name が存在する場合 diskSize を返す", () => {
			expect(getDiskSizeOrDefault(resultRow)).toBe("1.00KB");
		});
	});
});
