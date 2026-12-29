import path from 'node:path';
import {fileURLToPath} from 'node:url';

import type {StorybookConfig} from '@storybook/react-vite';

// eslint-disable-next-line
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
    stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
    addons: ['@storybook/addon-docs'],
    framework: '@storybook/react-vite',
    typescript: {
        check: false,
        reactDocgen: 'react-docgen-typescript',
    },
    core: {
        disableTelemetry: true,
    },
    async viteFinal(viteConfig) {
        viteConfig.resolve ??= {};
        viteConfig.resolve.alias = {
            ...((viteConfig.resolve.alias as Record<string, string>) ?? {}),
            '@gravity-ui/charts/core': path.resolve(__dirname, '../src/core/public.ts'),
            '@gravity-ui/charts-boxplot': path.resolve(
                __dirname,
                '../packages/charts-boxplot/src/index.ts',
            ),
            '@gravity-ui/charts': path.resolve(__dirname, '../src/index.ts'),
            '~core': path.resolve(__dirname, '../src/core'),
        };
        return viteConfig;
    },
};

export default config;
