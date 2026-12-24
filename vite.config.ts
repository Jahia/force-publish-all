import {defineConfig} from 'vitest/config';
import jahiaFederationPlugin from '@jahia/vite-federation-plugin';
import sbom from 'rollup-plugin-sbom';

export default defineConfig(({mode}) => ({
    build: {
        outDir: 'src/main/resources/javascript/apps'
    },
    // The federation plugin forces a production React build and emits assets,
    // neither of which fits the Vitest run (mode "test")
    plugins: mode === 'test' ? [] : [
        jahiaFederationPlugin({
            exposes: {
                './init': './src/javascript/init.js'
            }
        }),
        sbom({specVersion: '1.4', outDir: 'bom', outFilename: 'bom'})
    ],
    test: {
        globals: true,
        environment: 'jsdom',
        include: ['src/javascript/**/*.{test,spec}.{js,jsx}'],
        // @jahia/moonstone imports its stylesheet: let Vite process it instead of Node
        server: {deps: {inline: ['@jahia/moonstone']}},
        coverage: {
            provider: 'v8',
            include: ['src/javascript/**/*.{js,jsx}']
        }
    }
}));
