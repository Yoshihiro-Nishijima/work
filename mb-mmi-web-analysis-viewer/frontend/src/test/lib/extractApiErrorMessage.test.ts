import {
	extractApiErrorInfo,
	extractApiErrorMessage,
} from "lib/extractApiErrorMessage";
import { describe, expect, test } from "vitest";

// Response をモックする簡易ヘルパー
function mockResponse(body: string, init: { status?: number } = {}): Response {
	return new Response(body, {
		status: init.status ?? 500,
		headers: { "Content-Type": "application/json" },
	});
}

describe("extractApiErrorMessage", () => {
	test("AbortError default (silentAbort=true) -> undefined", async () => {
		const err = new DOMException("abort", "AbortError");
		const msg = await extractApiErrorMessage(err); // オプション未指定で undefined
		expect(msg).toBeUndefined();
	});

	test("AbortError silentAbort=false 指定 -> empty string", async () => {
		const err = new DOMException("abort", "AbortError");
		const msg = await extractApiErrorMessage(err, { silentAbort: false });
		expect(msg).toBe("");
	});

	test("JSON message 抽出", async () => {
		const res = mockResponse(JSON.stringify({ message: "hello" }));
		const err = { response: res };
		const msg = await extractApiErrorMessage(err);
		expect(msg).toBe("hello");
	});

	test("JSON fallback error/detail/msg 抽出", async () => {
		const res = mockResponse(JSON.stringify({ error: "oops" }));
		const err = { response: res };
		expect(await extractApiErrorMessage(err)).toBe("oops");
	});

	test("Plain text 抽出", async () => {
		const res = mockResponse("plain text error");
		const err = { response: res };
		const msg = await extractApiErrorMessage(err);
		expect(msg).toBe("plain text error");
	});

	test("空レスポンス -> status", async () => {
		const res = mockResponse("", { status: 404 });
		const err = { response: res };
		const msg = await extractApiErrorMessage(err);
		expect(msg).toBe("404");
	});

	test("一般 Error message", async () => {
		const err = new Error("generic boom");
		const msg = await extractApiErrorMessage(err);
		expect(msg).toBe("generic boom");
	});

	test("unknown エラー -> Request failed", async () => {
		const msg = await extractApiErrorMessage({});
		expect(msg).toBe("Request failed");
	});
});

describe("extractApiErrorInfo", () => {
	test("AbortError -> aborted=true, 他未定義", async () => {
		const err = new DOMException("aborted", "AbortError");
		const info = await extractApiErrorInfo(err);
		expect(info).toEqual({ aborted: true });
	});

	test("response 保持 + JSON message", async () => {
		const res = mockResponse(JSON.stringify({ message: "server down" }), {
			status: 503,
		});
		const err = { response: res }; // HTTPError 互換 (response プロパティ)
		const info = await extractApiErrorInfo(err);
		expect(info.aborted).toBe(false);
		expect(info.status).toBe(503);
		expect(info.message).toBe("server down");
	});

	test("response 保持 + 空本文 -> statusのみ", async () => {
		const res = mockResponse("", { status: 404 });
		const err = { response: res };
		const info = await extractApiErrorInfo(err);
		expect(info.status).toBe(404);
		expect(info.message).toBeUndefined();
	});

	test("一般 Error -> message 抽出", async () => {
		const err = new Error("boom");
		const info = await extractApiErrorInfo(err);
		expect(info).toEqual({
			aborted: false,
			message: "boom",
			status: undefined,
			timeout: false,
		});
	});

	test("response 保持 + JSON ネストメッセージ", async () => {
		const res = mockResponse(
			JSON.stringify({ detail: { error: "server down" } }),
			{
				status: 503,
			},
		);
		const err = { response: res }; // HTTPError 互換 (response プロパティ)
		const info = await extractApiErrorInfo(err);
		expect(info.aborted).toBe(false);
		expect(info.status).toBe(503);
		expect(info.message).toBe("server down");
	});

	test("unknown -> 汎用 fallback 除外され messageなし", async () => {
		const info = await extractApiErrorInfo({});
		expect(info).toEqual({ aborted: false });
	});
});
