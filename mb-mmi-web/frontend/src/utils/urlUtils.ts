/**
 * window.location.pathname が指定パスで始まるかを判定
 * @param path 指定パス
 * @returns 指定パスで始まるか否か
 */
export const startsWithPath = (path: string): boolean => {
	return window.location.pathname.startsWith(path);
};

/**
 * window.location.pathname が指定パスと一致するかを判定
 * @param path 指定パス
 * @returns 指定パスと一致するか否か
 */
export const equalsPath = (path: string): boolean => {
	return window.location.pathname === path;
};

/**
 * window.location.pathname から指定パスを除いた部分を / 区切りで配列にして返す
 * 例）/test-run/ResultA/1-2 で path が /test-run/ の場合、["ResultA", "1-2"] を返す
 * @param path 指定パス
 * @returns パラメータの配列
 */
export const getPathParams = (path: string): string[] => {
	return window.location.pathname.replace(path, "").split("/");
};

/**
 * window.location.pathname からルートパス部分だけを抽出
 * 例) "/test-run/ResultA/1-2" -> "/test-run"
 * @returns ルートパス (未取得なら "/")
 */
export const getRouteBasePath = (): string => {
	const pathname = window.location.pathname;
	if (pathname === "/") return "/";

	const firstSlashIndex = pathname.indexOf("/", 1);
	if (firstSlashIndex === -1) return pathname;
	return pathname.slice(0, firstSlashIndex);
};
