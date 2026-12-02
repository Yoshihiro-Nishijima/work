import { Provider as JotaiProvider, createStore } from "jotai";
import { type ReactNode, createContext, useContext, useState } from "react";

import { createAnalysisViewerHistogramListAtom } from "../state/analysisViewerHistogramList";
import {
	type AnalysisViewerHistogramProvider,
	BackendAnalysisViewerHistogramProvider,
} from "./AnalysisViewerHistogramProvider";

const HistogramProviderContext =
	createContext<AnalysisViewerHistogramProvider | null>(null);
const HistogramListAtomContext = createContext<ReturnType<
	typeof createAnalysisViewerHistogramListAtom
> | null>(null);

type Props = {
	children: ReactNode;
	provider?: AnalysisViewerHistogramProvider;
};

export const AnalysisViewerHistogramFeatureProvider = ({
	children,
	provider,
}: Props) => {
	const [store] = useState(createStore);
	const [listAtom] = useState(createAnalysisViewerHistogramListAtom);
	const [defaultProvider] = useState(
		() => new BackendAnalysisViewerHistogramProvider(),
	);

	return (
		<JotaiProvider store={store}>
			<HistogramProviderContext.Provider value={provider ?? defaultProvider}>
				<HistogramListAtomContext.Provider value={listAtom}>
					{children}
				</HistogramListAtomContext.Provider>
			</HistogramProviderContext.Provider>
		</JotaiProvider>
	);
};

export const useAnalysisViewerHistogramProvider =
	(): AnalysisViewerHistogramProvider => {
		const provider = useContext(HistogramProviderContext);
		if (provider == null) {
			throw new Error(
				"useValueRangeFilterList must be used within " +
					"AnalysisViewerHistogramFeatureProvider.",
			);
		}
		return provider;
	};

export const useAnalysisViewerHistogramListAtom = (): ReturnType<
	typeof createAnalysisViewerHistogramListAtom
> => {
	const listAtom = useContext(HistogramListAtomContext);
	if (listAtom == null) {
		throw new Error(
			"useValueRangeFilterList must be used within " +
				"AnalysisViewerHistogramFeatureProvider.",
		);
	}
	return listAtom;
};
