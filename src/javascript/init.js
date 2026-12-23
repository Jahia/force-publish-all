import {registry} from '@jahia/ui-extender';
import register from './ForcePublishAll/register';
import {I18N_NAMESPACE} from './ForcePublishAll/i18n';

export default function () {
    window.jahia.i18n.loadNamespaces(I18N_NAMESPACE);
    registry.add('callback', 'forcePublishAll', {
        targets: ['jahiaApp-init:50'],
        callback: register
    });
}

console.debug('%c Force publish all is activated', 'color: #3c8cba');
