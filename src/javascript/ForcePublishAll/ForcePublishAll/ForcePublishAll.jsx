import React, {useEffect, useRef} from 'react';
import PropTypes from 'prop-types';
import {Button, Modal, ModalBody, ModalFooter, ModalHeader} from '@jahia/moonstone';
import {useTranslation} from 'react-i18next';
import {I18N_NAMESPACE} from '../i18n';

const TITLE_ID = 'force-publish-all-title';
const DESC_ID = 'force-publish-all-description';
const PATH_ID = 'force-publish-all-path';

const ForcePublishAll = ({onClose, onConfirm, onExit, isOpen, path, isLoading = false, status = null}) => {
    const {t} = useTranslation(I18N_NAMESPACE);

    // Capture the element that had focus when the dialog opened so we can
    // restore focus to it once the dialog is dismissed (WCAG 2.2 focus management).
    const triggerRef = useRef(null);
    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (isOpen && !triggerRef.current) {
            triggerRef.current = document.activeElement;
        }

        // The moonstone Modal has no exit transition: run the exit step as soon as it closes.
        if (wasOpenRef.current && !isOpen) {
            if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
                triggerRef.current.focus();
            }

            triggerRef.current = null;
            onExit();
        }

        wasOpenRef.current = isOpen;
    }, [isOpen, onExit]);

    let statusMessage = '';
    if (status === 'success') {
        statusMessage = t('dialog.success');
    } else if (status === 'error') {
        statusMessage = t('dialog.error');
    }

    return (
        <Modal
            isOpen={isOpen}
            size="medium"
            role="alertdialog"
            aria-labelledby={TITLE_ID}
            aria-describedby={`${DESC_ID} ${PATH_ID}`}
            data-cm-role="force-publish-dialog"
            onOpenChange={open => {
                // Escape and a click outside the dialog close it, like the Cancel button
                if (!open) {
                    onClose();
                }
            }}
        >
            <>
                <ModalHeader id={TITLE_ID} title={t('dialog.title')}/>
                <ModalBody>
                    <p id={DESC_ID}>
                        {t('dialog.consequence')}
                    </p>
                    <p id={PATH_ID}>
                        {t('dialog.path', {path})}
                    </p>
                    <output aria-live="polite" aria-atomic="true">
                        {statusMessage}
                    </output>
                </ModalBody>
                <ModalFooter>
                    <Button type="button" size="big" label={t('dialog.cancel')} onClick={onClose}/>
                    <Button
                        type="button"
                        size="big"
                        color="accent"
                        data-cm-role="force-publish-button"
                        label={t('dialog.confirm')}
                        disabled={isLoading}
                        aria-busy={isLoading}
                        onClick={onConfirm}
                    />
                </ModalFooter>
            </>
        </Modal>
    );
};

ForcePublishAll.propTypes = {
    onClose: PropTypes.func.isRequired,
    onConfirm: PropTypes.func.isRequired,
    onExit: PropTypes.func.isRequired,
    isOpen: PropTypes.bool.isRequired,
    path: PropTypes.string.isRequired,
    isLoading: PropTypes.bool,
    status: PropTypes.oneOf(['success', 'error', null])
};

export default ForcePublishAll;
