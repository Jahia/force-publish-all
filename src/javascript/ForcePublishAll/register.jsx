import React from 'react';
import {registry} from '@jahia/ui-extender';
import {CloudUpload} from '@jahia/moonstone';
import {ForcePublishAllActionComponent} from './ForcePublishAllComponent';
import {I18N_NAMESPACE} from './i18n';

export default function () {
    registry.add('action', 'forcePublishAll', {
        buttonIcon: <CloudUpload/>,
        buttonLabel: `${I18N_NAMESPACE}:label.action.forcePublishAll`,
        buttonLabelShort: `${I18N_NAMESPACE}:label.action.forcePublishAll`,
        targets: ['publishMenu:99'],
        component: ForcePublishAllActionComponent
    });
}
