import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { localStorageUtil } from "~/lib/LocalStorageUtil";

describe("localStorageUtilのテスト", () => {
	const STORAGE_KEY = "mb-mmi";

	beforeEach(() => {
		localStorage.clear();
		// sort確認のため、登録順序を非sort状態にしている
		localStorage.setItem("test", "test_value");
		localStorage.setItem(`test/${STORAGE_KEY}/${STORAGE_KEY}`, '"test_value2"');
		localStorage.setItem(`${STORAGE_KEY}/storage1/storage1-3`, '""');
		localStorage.setItem(`${STORAGE_KEY}/storage1/storage1-1`, '"abc"');
		localStorage.setItem(`${STORAGE_KEY}/storage1/storage1-2`, '"def"');
		localStorage.setItem(
			`${STORAGE_KEY}/storage1/storage1-1/storage1-1-2/storage1-1-2-2`,
			'"pqr"',
		);
		localStorage.setItem(
			`${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}`,
			'"storage_key"',
		);
		localStorage.setItem(
			`${STORAGE_KEY}/storage1/storage1-1/storage1-1-2/storage1-1-2-1`,
			"mno",
		); // フォーマットが壊れているデータ
		localStorage.setItem(
			`${STORAGE_KEY}/storage1/storage1-1/storage1-1-1`,
			'"ghi"',
		);
		localStorage.setItem(
			`${STORAGE_KEY}/storage1/storage1-1/storage1-1-2`,
			'{"prop1":"jkl","prop2":{"prop2_1":123,"prop2_2":true,"prop2_3":[10,11,12]}}',
		);
		localStorage.setItem(`${STORAGE_KEY}/storage1`, '"storage1_value"');
		localStorage.setItem(`${STORAGE_KEY}/storage2`, '"storage2_value"');
		localStorage.setItem(`${STORAGE_KEY}/storage+`, '"storage2_value"'); // 不正なpathのデータ 操作できないことを確認するため
	});

	afterEach(() => {
		vi.restoreAllMocks();
		localStorage.clear();
	});

	test("全キー一覧を取得", () => {
		const keyList = localStorageUtil.list("");
		expect(keyList).toStrictEqual([
			`${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}`,
			"storage+",
			"storage1",
			"storage1/storage1-1",
			"storage1/storage1-1/storage1-1-1",
			"storage1/storage1-1/storage1-1-2",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-1",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
			"storage1/storage1-2",
			"storage1/storage1-3",
			"storage2",
		]);
	});

	test("path配下のキー一覧を取得(階層指定1)", () => {
		const keyList = localStorageUtil.list("storage1");
		expect(keyList).toStrictEqual([
			"storage1",
			"storage1/storage1-1",
			"storage1/storage1-1/storage1-1-1",
			"storage1/storage1-1/storage1-1-2",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-1",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
			"storage1/storage1-2",
			"storage1/storage1-3",
		]);
	});

	test("path配下のキー一覧を取得(階層指定2)", () => {
		const keyList = localStorageUtil.list("storage1/storage1-1");
		expect(keyList).toStrictEqual([
			"storage1/storage1-1",
			"storage1/storage1-1/storage1-1-1",
			"storage1/storage1-1/storage1-1-2",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-1",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
		]);
	});

	test("path配下のキー一覧を取得(階層指定3)", () => {
		const keyList = localStorageUtil.list("storage1/storage1-1/storage1-1-2");
		expect(keyList).toStrictEqual([
			"storage1/storage1-1/storage1-1-2",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-1",
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
		]);
	});

	test("path配下のキー一覧を取得(階層指定4)", () => {
		const keyList = localStorageUtil.list(
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
		);
		expect(keyList).toStrictEqual([
			"storage1/storage1-1/storage1-1-2/storage1-1-2-2",
		]);
	});

	test("path配下のキー一覧を取得(pathにmb-mmiが含まれる)", () => {
		const keyList = localStorageUtil.list(`${STORAGE_KEY}`);
		expect(keyList).toStrictEqual([
			`${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}`,
		]);
	});

	test("path配下のキー一覧を取得(該当なし)", () => {
		// サブディレクトリ名に一致
		const keyList1 = localStorageUtil.list("storage1-1");
		expect(keyList1).toStrictEqual([]);
		// 先頭が一致
		const keyList2 = localStorageUtil.list("s");
		expect(keyList2).toStrictEqual([]);
	});

	test("path配下のキー一覧を取得(Pathフォーマット不正)", () => {
		const keyList = localStorageUtil.list("storage+");
		expect(keyList).toEqual(undefined);
	});

	test("pathの値を取得(文字列)", () => {
		const value = localStorageUtil.get("storage1/storage1-1/storage1-1-1");
		expect(value).toEqual("ghi");
	});

	test("pathの値を取得(オブジェクト)", () => {
		const value = localStorageUtil.get("storage1/storage1-1/storage1-1-2");
		const obj = {
			prop1: "jkl",
			prop2: {
				prop2_1: 123,
				prop2_2: true,
				prop2_3: [10, 11, 12],
			},
		};
		expect(value).toEqual(obj);
	});

	test("pathの値を取得(pathにmb-mmiが含まれる)", () => {
		const value = localStorageUtil.get(
			`${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}/${STORAGE_KEY}`,
		);
		expect(value).toEqual("storage_key");
	});

	test("pathの値を取得(該当キーなし)", () => {
		const value = localStorageUtil.get("abcdefg");
		expect(value).toEqual(undefined);
	});

	test("pathの値を取得(Pathフォーマット不正)", () => {
		const value = localStorageUtil.get("storage+");
		expect(value).toEqual(undefined);
	});

	test("pathの値を取得(データフォーマット不正)", () => {
		const value = localStorageUtil.get(
			"storage1/storage1-1/storage1-1-2/storage1-1-2-1",
		);
		expect(value).toEqual(undefined);
	});

	test("pathに値を設定(新規,文字列)", () => {
		const path = "new_path/new_sub_path";
		const value = "new_value";
		const isSuccess = localStorageUtil.set(path, value);

		// setが成功すること
		expect(isSuccess).toEqual(true);

		// 設定した値が取得できること
		const storageValue = localStorageUtil.get(path);
		expect(storageValue).toEqual(value);
	});

	test("pathに値を設定(新規,オブジェクト)", () => {
		const path = "new_path/new_sub_path";
		const value = {
			prop1: "jkl",
			prop2: {
				prop2_1: 123,
				prop2_2: true,
				prop2_3: [10, 11, 12],
			},
		};
		const isSuccess = localStorageUtil.set(path, value);

		// setが成功すること
		expect(isSuccess).toEqual(true);

		// 設定した値が取得できること
		const storageValue = localStorageUtil.get(path);
		expect(storageValue).toEqual(value);
	});

	test("pathに値を設定(上書き)", () => {
		const path = "storage1/storage1-1/storage1-1-2";
		const value = "new_value";
		const isSuccess = localStorageUtil.set(path, value);

		// setが成功すること
		expect(isSuccess).toEqual(true);

		// 設定した値が取得できること
		const storageValue = localStorageUtil.get(path);
		expect(storageValue).toEqual(value);
	});

	test("pathに値を設定(容量オーバー)", () => {
		const path = "storage1/storage1-1/storage1-1-2";
		const value = "new_value";
		function mockSetItem(_key: string, _value: string): void {
			throw new Error("mock: Storage is Full.");
		}
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(mockSetItem);

		// setが失敗すること
		const isSuccess = localStorageUtil.set(path, value);
		expect(isSuccess).toEqual(false);
	});

	test("pathに値を設定(Pathフォーマット不正)", () => {
		const path = "storage1/storage1-1/storage1-1-2+";
		const value = "new_value";
		const isSuccess = localStorageUtil.set(path, value);
		expect(isSuccess).toEqual(false);
	});

	test("初期化", () => {
		localStorageUtil.init();
		expect(localStorage.length).toEqual(2);
		expect([localStorage.key(0), localStorage.key(1)].sort(undefined)).toEqual(
			["test", `test/${STORAGE_KEY}/${STORAGE_KEY}`].sort(undefined),
		);
	});

	test("pathを削除", () => {
		const path = "storage1/storage1-1/storage1-1-2";
		const isSuccess = localStorageUtil.delete(path);

		// 削除が成功すること
		expect(isSuccess).toEqual(true);

		// storageから値が削除がされていること
		const value = localStorageUtil.get(path);
		expect(value).toEqual(undefined);
	});

	test("pathを削除(該当キーなし)", () => {
		const path = "storage1/storage1-1/storage1-1-4";
		const isSuccess = localStorageUtil.delete(path);

		// 削除が成功すること
		expect(isSuccess).toEqual(true);

		// storageから値が削除がされていること
		const value = localStorageUtil.get(path);
		expect(value).toEqual(undefined);
	});

	test("pathを削除(Pathフォーマット不正)", () => {
		const path = "storage+";
		const isSuccess = localStorageUtil.delete(path);
		expect(isSuccess).toEqual(false);
	});

	test("pathフォーマット確認", () => {
		// ルート直下
		// 空文字はNG
		expect(localStorageUtil.isValidPath("")).toEqual(false);
		// 文字数1はOK
		expect(localStorageUtil.isValidPath("a")).toEqual(true);
		// 文字数64はOK
		expect(
			localStorageUtil.isValidPath(
				"0123456789012345678901234567890123456789012345678901234567890123",
			),
		).toEqual(true);
		// 文字数65はNG
		expect(
			localStorageUtil.isValidPath(
				"01234567890123456789012345678901234567890123456789012345678901234",
			),
		).toEqual(false);
		// 文字種類
		expect(
			localStorageUtil.isValidPath(
				"0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-",
			),
		).toEqual(true);
		expect(localStorageUtil.isValidPath(" ")).toEqual(false);
		expect(localStorageUtil.isValidPath('"')).toEqual(false);
		expect(localStorageUtil.isValidPath("#")).toEqual(false);
		expect(localStorageUtil.isValidPath("$")).toEqual(false);
		expect(localStorageUtil.isValidPath("%")).toEqual(false);
		expect(localStorageUtil.isValidPath("&")).toEqual(false);
		expect(localStorageUtil.isValidPath("'")).toEqual(false);
		expect(localStorageUtil.isValidPath("(")).toEqual(false);
		expect(localStorageUtil.isValidPath(")")).toEqual(false);
		expect(localStorageUtil.isValidPath("*")).toEqual(false);
		expect(localStorageUtil.isValidPath("+")).toEqual(false);
		expect(localStorageUtil.isValidPath(",")).toEqual(false);
		expect(localStorageUtil.isValidPath(".")).toEqual(false);
		expect(localStorageUtil.isValidPath("/")).toEqual(false);
		expect(localStorageUtil.isValidPath(":")).toEqual(false);
		expect(localStorageUtil.isValidPath(";")).toEqual(false);
		expect(localStorageUtil.isValidPath("<")).toEqual(false);
		expect(localStorageUtil.isValidPath("=")).toEqual(false);
		expect(localStorageUtil.isValidPath(">")).toEqual(false);
		expect(localStorageUtil.isValidPath("?")).toEqual(false);
		expect(localStorageUtil.isValidPath("@")).toEqual(false);
		expect(localStorageUtil.isValidPath("[")).toEqual(false);
		expect(localStorageUtil.isValidPath("\\")).toEqual(false);
		expect(localStorageUtil.isValidPath("]")).toEqual(false);
		expect(localStorageUtil.isValidPath("^")).toEqual(false);
		expect(localStorageUtil.isValidPath("`")).toEqual(false);
		expect(localStorageUtil.isValidPath("{")).toEqual(false);
		expect(localStorageUtil.isValidPath("|")).toEqual(false);
		expect(localStorageUtil.isValidPath("}")).toEqual(false);
		expect(localStorageUtil.isValidPath("~")).toEqual(false);
		// 制御文字
		expect(localStorageUtil.isValidPath("\n")).toEqual(false);
		expect(localStorageUtil.isValidPath("\r")).toEqual(false);
		expect(localStorageUtil.isValidPath("\t")).toEqual(false);
		// 全角文字
		expect(localStorageUtil.isValidPath("　")).toEqual(false);
		expect(localStorageUtil.isValidPath("あ")).toEqual(false);

		// サブディレクトリ
		// 空文字はNG
		expect(localStorageUtil.isValidPath("storage1/")).toEqual(false);
		// 文字数1はOK
		expect(localStorageUtil.isValidPath("storage1/a")).toEqual(true);
		// 文字数64はOK
		expect(
			localStorageUtil.isValidPath(
				"storage1/0123456789012345678901234567890123456789012345678901234567890123",
			),
		).toEqual(true);
		// 文字数65はNG
		expect(
			localStorageUtil.isValidPath(
				"storage1/01234567890123456789012345678901234567890123456789012345678901234",
			),
		).toEqual(false);
		// 文字種類
		expect(
			localStorageUtil.isValidPath(
				"storage1/0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-",
			),
		).toEqual(true);
		expect(localStorageUtil.isValidPath("storage1/ ")).toEqual(false);
		expect(localStorageUtil.isValidPath('storage1/"')).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/#")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/$")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/%")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/&")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/'")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/(")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/)")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/*")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/+")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/,")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/.")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1//")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/:")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/;")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/<")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/=")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/>")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/?")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/@")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/[")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/\\")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/]")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/^")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/`")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/{")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/|")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/}")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/~")).toEqual(false);
		// 制御文字
		expect(localStorageUtil.isValidPath("storage1/\n")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/\r")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/\t")).toEqual(false);
		// 全角文字
		expect(localStorageUtil.isValidPath("storage1/　")).toEqual(false);
		expect(localStorageUtil.isValidPath("storage1/あ")).toEqual(false);

		// 「サブディレクトリのサブディレクトリ」の文字チェックは、
		// サブディレクトリと同一の正規表現を使うため省略

		// 階層深さチェック
		expect(localStorageUtil.isValidPath("t1/t2/t3/t4")).toEqual(true);
		expect(localStorageUtil.isValidPath("t1/t2/t3/t4/t5")).toEqual(false);
	});
});
