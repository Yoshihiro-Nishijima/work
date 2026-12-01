import type { StorybookConfig } from '@storybook/react-vite'
const path = require("path");
const { loadConfigFromFile, mergeConfig } = require("vite");

const config: StorybookConfig = {
  stories: [
    '../src/components/**/*.mdx', '../src/components/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../src/features/**/*.mdx', '../src/features/**/*.stories.@(js|jsx|mjs|ts|tsx)'
  ],
  addons: [
    '@storybook/addon-onboarding',
    '@storybook/addon-links',
    '@storybook/addon-essentials',
    '@chromatic-com/storybook',
    '@storybook/addon-interactions'
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {}
  },
  // vite設定を読み込む
  async viteFinal(config, { configType }) {
    const { config: userConfig } = await loadConfigFromFile(
      path.resolve(__dirname, "../vite.config.ts")
    );

    if (config.resolve) {
      config.resolve.alias = {
							...config.resolve?.alias,
							"~/features/display-setting/hooks/useDefectDisplay": path.resolve(
								__dirname,
								"../src/features/display-setting/hooks/mocks/useDefectDisplay.mock.ts",
							),
							"~/features/login/hooks/useLogin": path.resolve(
								__dirname,
								"../src/features/login/hooks/mocks/useLogin.mock.ts",
							),
							"~/features/misc/hooks/useResultsJobType": path.resolve(
								__dirname,
								"../src/features/misc/hooks/mocks/useResultsJobType.mock.ts",
							),
							"~/features/misc/hooks/useImageViewProp": path.resolve(
								__dirname,
								"../src/features/misc/hooks/mocks/useImageViewProp.mock.ts",
							),
							"~/features/recipe/hooks/useAreaNos": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useAreaNos.mock.ts",
							),
							"~/features/recipe/hooks/useCorrectionParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useCorrectionParam.mock.ts",
							),
							"~/features/recipe/hooks/useCustomParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useCustomParam.mock.ts",
							),
							"~/features/recipe/hooks/useImportedParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useImportedParam.mock.ts",
							),
							"~/features/recipe/hooks/useInspectionParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useInspectionParam.mock.ts",
							),
							"~/features/recipe/hooks/useMatchingParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useMatchingParam.mock.ts",
							),
							"~/features/recipe/hooks/useModels": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useModels.mock.ts",
							),
							"~/features/recipe/hooks/useRecipeCommonParam": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useRecipeCommonParam.mock.ts",
							),
							"~/features/recipe/hooks/useReExecute": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useReExecute.mock.ts",
							),
							"~/features/recipe/hooks/useReTestRun": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useReTestRun.mock.ts",
							),
							"~/features/recipe/hooks/useSegmentation": path.resolve(
								__dirname,
								"../src/features/recipe/hooks/mocks/useSegmentation.mock.ts",
							),
							"~/features/users/hooks/useLoginedUser": path.resolve(
								__dirname,
								"../src/features/users/hooks/mock/useLoginedUser.mock.ts",
							),
						};
    };

    return mergeConfig(config, {
      ...userConfig,
      plugins: [],
    });
  },

}
export default config
