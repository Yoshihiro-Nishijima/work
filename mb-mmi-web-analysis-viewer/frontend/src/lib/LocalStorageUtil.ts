const STORAGE_KEY = "mb-mmi";

/**
 * ローカルストレージのカスタムフック
 */
class LocalStorageUtil {
	/**
	 * ローカルストレージを初期化する。
	 */
	init(): void {
		// ローカルストレージに自動的に作成される「MSW_COOKEI_STORE」を消さないため、キーのチェックを行っている。
		const keyList = this.#getKeyList("");
		// 初期化時はゴミデータも削除するため、pathのフォーマットをチェックしない。
		keyList.map((key) => {
			localStorage.removeItem(key);
			return 0;
		});
	}

	/**
	 * ローカルストレージからpathに保存された値を取得する。
	 * @param path 保存先のパス
	 * @returns path に保存された値。取得失敗時は undefined
	 */
	get(path: string): string | object | undefined {
		if (!this.isValidPath(path)) {
			return undefined;
		}
		const strValue = localStorage.getItem(this.#pathToKey(path));
		if (strValue == null) {
			return undefined;
		}
		try {
			const jsonValue = JSON.parse(strValue);
			return jsonValue;
		} catch (e) {
			// parseに失敗すると例外が発生する
			console.error(e);
			return undefined;
		}
	}

	/**
	 * ローカルストレージのpath配下にあるキーの一覧を取得する。
	 * @param path 保存先のパス
	 * @returns キーの一覧
	 */
	#getKeyList(path: string): string[] {
		const keyList: string[] = [];
		const pattern = this.#pathToKey(path);
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key === pattern || (key?.startsWith(`${pattern}/`) ?? false)) {
				keyList.push(key ?? "");
			}
		}
		return keyList;
	}

	/**
	 * ローカルストレージのpath配下にあるキーの一覧を取得する。
	 * @param path 保存先のパス(path=''ならば全部取得)
	 * @returns キーの一覧。取得失敗時は undefined
	 */
	list(path: string): string[] | undefined {
		if (!this.isValidPath(path) && path !== "") {
			return undefined;
		}
		return this.#getKeyList(path).map(this.#keyToPath).sort();
	}

	/**
	 * ローカルストレージのpathに値を保存する。
	 * @param path 保存先のパス
	 * @param item 保存内容
	 * @returns 保存成功ならば true
	 */
	set(path: string, item: string | object): boolean {
		if (!this.isValidPath(path)) {
			return false;
		}

		try {
			localStorage.setItem(this.#pathToKey(path), JSON.stringify(item));
		} catch (e) {
			// ストレージに空きがないと例外が発生する
			console.error(e);
			return false;
		}
		return true;
	}

	/**
	 * ローカルストレージのpathに保存された内容を削除する。
	 * @param path 保存先のパス
	 * @returns 削除成功ならば true
	 */
	delete(path: string): boolean {
		if (!this.isValidPath(path)) {
			return false;
		}
		localStorage.removeItem(this.#pathToKey(path));
		return true;
	}

	/**
	 * pathが正規フォーマットか確認する。
	 * @param path パス
	 * @returns 正規フォーマットならば true
	 */
	isValidPath(path: string): boolean {
		const re = /^[\w-]{1,64}(\/[\w-]{1,64}){0,3}$/;
		return re.test(path);
	}

	/**
	 * pathからStorageキーを作成する。
	 * @param path パス
	 * @returns Storageキー
	 */
	#pathToKey(path: string): string {
		return path !== "" ? `${STORAGE_KEY}/${path}` : `${STORAGE_KEY}`;
	}

	/**
	 * Storageキーからpathを作成する。
	 * @param key Storageキー
	 * @returns パス
	 */
	#keyToPath(key: string): string {
		const re = new RegExp(`^${STORAGE_KEY}/`);
		return key.replace(re, "");
	}
}

/**
 * ローカルストレージのカスタムフック
 */
export const localStorageUtil = new LocalStorageUtil();
