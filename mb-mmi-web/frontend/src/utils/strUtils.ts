// 文字列に値があるか否か(undefined, null, 空文字, 空白以外は true)
export const hasValue = (str?: string): boolean =>
	str != null && str.trim() !== "";

// 文字列に値が無いか否か(undefined, null, 空文字, 空白は true)
export const isEmpty = (str?: string): boolean =>
	str == null || str.trim() === "";

//　文字列をパスカルケースに変換
export const toPascalCase = (str: string): string => {
	return str
		.replace(/[_\- ]+/g, " ")
		.split(" ")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
		.join("");
};
