import {vi} from 'vitest';
import {registry} from '@jahia/ui-extender';
import init from './init';

vi.mock('@jahia/ui-extender', () => ({
    registry: {add: vi.fn()}
}));

vi.mock('./ForcePublishAll/register', () => ({default: vi.fn()}));

describe('init', () => {
    afterEach(() => {
        delete window.jahia;
    });

    test('loads the i18n namespace named after the module, so the labels are translated', () => {
        const loadNamespaces = vi.fn();
        window.jahia = {i18n: {loadNamespaces}};

        init();

        // The app-shell fetches /modules/<namespace>/javascript/locales/<lang>.json: the namespace
        // must be the module id (the Maven artifactId), forcePublishAll
        expect(loadNamespaces).toHaveBeenCalledWith('forcePublishAll');
    });

    test('registers the action at app-shell initialisation', () => {
        window.jahia = {i18n: {loadNamespaces: vi.fn()}};

        init();

        expect(registry.add).toHaveBeenCalledWith('callback', 'forcePublishAll', expect.objectContaining({
            targets: ['jahiaApp-init:50']
        }));
    });
});
