import { HTTPError } from "ky";

// オプション: silentAbort (default: true)
// true  : AbortError を undefined で返し、呼び出し側でログ不要にできる (推奨)
// false : AbortError でも空文字 "" を返す (古い互換用途)
export interface ExtractApiErrorOptions {
	silentAbort?: boolean;
}

// 構造化情報インターフェース
export interface ApiErrorInfo {
	// AbortController による中断
	aborted: boolean;
	// HTTP ステータス (取得できた場合)
	status?: number;
	// 抽出したメッセージ (空文字は意味なしとして除外)
	message?: string;
	// タイムアウト
	timeout?: boolean;
}

/**
 * - API エラーからメッセージ文字列 (または undefined) を抽出
 * - 優先順位: AbortError -> undefined/"" -> JSON 内 message|error|detail|msg -> plain text -> status code -> fallback
 * @param error
 * @param options
 * @returns  AbortError 時は undefined を返し、それ以外はメッセージ(空文字含む)を返す
 */
export async function extractApiErrorMessage(
	error: unknown,
	options: ExtractApiErrorOptions = {},
): Promise<string | undefined> {
	if (!error) return "Request failed";
	const { silentAbort = true } = options;

	// AbortError 処理
	const abortName = (error as { name?: string })?.name;
	if (abortName === "AbortError") {
		return silentAbort ? undefined : "";
	}

	// ky の HTTPError であれば response を持つ
	if (error instanceof HTTPError) {
		return await parseResponse(error.response);
	}

	// HTTPError 以外でも response を持つケース (手動 throw 等) に対応
	const maybeResponse = (error as { response?: Response }).response;
	if (maybeResponse instanceof Response) {
		return await parseResponse(maybeResponse);
	}

	// 一般 Error
	if (error instanceof Error) {
		// メッセージがあればそのまま返すが、非常に汎用的な場合は fallback にする
		if (error.message && error.message.trim().length > 0)
			return error.message.trim();
	}
	return "Request failed";
}

async function parseResponse(res: Response): Promise<string | undefined> {
	try {
		const cloned = res.clone();
		const text = await cloned.text();
		if (!text) return String(res.status);
		// JSON 解析試行
		try {
			const json = JSON.parse(text);
			const msg =
				json.message ?? json.error ?? json.detail ?? json.msg ?? undefined;
			if (typeof msg === "string" && msg.length > 0) return msg;
			//  ネストメッセージに対応
			const detail =
				msg.message ?? msg.error ?? msg.detail ?? msg.msg ?? undefined;
			if (typeof detail === "string" && detail.length > 0) return detail;
		} catch {
			// JSON でない場合はそのまま text を利用
		}
		if (text.trim().length > 0) return text.trim();
		return String(res.status);
	} catch {
		return String(res.status);
	}
}

/**
 * error から aborted / status / message を抽出する拡張版。
 * - AbortError: { aborted: true, status: undefined, message: undefined }
 * - HTTPError / response 保持: status を設定し、extractApiErrorMessage で得た message を設定
 * - 一般 Error: status なし、message は extractApiErrorMessage の結果 ("Request failed" は汎用なので除外)
 */
export async function extractApiErrorInfo(
	error: unknown,
): Promise<ApiErrorInfo> {
	const aborted = (error as { name?: string })?.name === "AbortError";
	if (aborted) {
		return { aborted: true };
	}

	let status: number | undefined;
	let response: Response | undefined;

	if (error instanceof HTTPError) {
		response = error.response;
		status = response.status;
	} else if ((error as { response?: Response }).response instanceof Response) {
		response = (error as { response: Response }).response;
		status = response.status;
	}

	// 既存ロジックでメッセージ取得 (Abort は既に除外済みなのでデフォルト silentAbort=true の影響なし)
	const rawMessage = await extractApiErrorMessage(error);
	let message =
		rawMessage &&
		rawMessage !== "Request failed" &&
		rawMessage.trim().length > 0
			? rawMessage.trim()
			: undefined;

	// ステータスコード文字列のみ ("404" 等) は汎用 fallback とみなし message から除外
	if (message && /^\d{3}$/.test(message)) {
		message = undefined;
	}

	const timeout =
		status === 408 ||
		(error instanceof Error && error.name === "TimeoutError") ||
		message?.includes("timeout") ||
		// kyのタイムアウトメッセージが「Request timed out」
		message?.includes("timed out");

	return { aborted: false, status, message, timeout };
}
