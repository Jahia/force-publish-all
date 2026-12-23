import React from 'react';
import {render, fireEvent} from '@testing-library/react';
import {ForcePublishAllActionComponent} from './ForcePublishAllComponent';
import ForcePublishAll from './ForcePublishAll';
import {useMutation} from '@apollo/client';
import {ComponentRendererContext} from '@jahia/ui-extender';
import {vi} from 'vitest';

// --- Mocks -----------------------------------------------------------------

vi.mock('@apollo/client', () => ({
    useMutation: vi.fn(),
    useApolloClient: vi.fn(() => ({
        cache: {flushNodeEntryByPath: vi.fn()}
    }))
}));

vi.mock('@jahia/data-helper', () => ({
    useNodeChecks: vi.fn(() => ({
        loading: false,
        checksResult: true,
        node: {path: '/sites/digitall/home'}
    }))
}));

vi.mock('@jahia/ui-extender', async () => {
    const {default: React2} = await import('react');
    return {
        ComponentRendererContext: React2.createContext({}),
        registry: {
            get: vi.fn(),
            find: vi.fn(() => [])
        }
    };
});

vi.mock('react-i18next', () => ({
    useTranslation: () => ({t: key => key})
}));

// Lightweight moonstone mocks: Button forwards label + handlers, Modal renders its children while open.
vi.mock('@jahia/moonstone', async () => {
    const {default: React3} = await import('react');
    return {
        Button: ({label, onClick, disabled, ...props}) => React3.createElement(
            'button',
            {onClick, disabled, 'data-label': label, ...props},
            label
        ),
        CloudUpload: () => null,
        Modal: ({isOpen, onOpenChange, children, ...props}) => (isOpen ? React3.createElement('div', props, children) : null),
        ModalHeader: ({title, ...props}) => React3.createElement('header', props, title),
        ModalBody: ({children}) => React3.createElement('div', null, children),
        ModalFooter: ({children}) => React3.createElement('footer', null, children)
    };
});

// --- Helpers ---------------------------------------------------------------

const buildRenderer = () => {
    const props = {};
    return {
        render: vi.fn((id, Component, p) => {
            Object.assign(props, p);
        }),
        setProperties: vi.fn((id, patch) => {
            Object.assign(props, patch);
        }),
        destroy: vi.fn(),
        getProps: () => props
    };
};

// A Render prop that simply exposes its onClick so the test can "click" the action.
const RenderStub = ({onClick}) => (
    <button type="button" data-testid="action-trigger" onClick={onClick}>action</button>
);

const renderAction = renderer => {
    const utils = render(
        <ComponentRendererContext.Provider value={renderer}>
            <ForcePublishAllActionComponent path="/sites/digitall/home" render={RenderStub}/>
        </ComponentRendererContext.Provider>
    );
    fireEvent.click(utils.getByTestId('action-trigger'));
    return utils;
};

// Render the dialog directly with the props captured by the renderer.
const renderDialog = renderer => {
    const p = renderer.getProps();
    return render(
        <ForcePublishAll
            isOpen={p.isOpen}
            path={p.path}
            isLoading={p.isLoading}
            status={p.status}
            onClose={p.onClose}
            onConfirm={p.onConfirm}
            onExit={p.onExit || (() => {})}
        />
    );
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('ForcePublishAllActionComponent', () => {
    it('triggers the mutation when Force Publish (confirm) is clicked', () => {
        const mutation = vi.fn(() => Promise.resolve({data: {}}));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        const dialog = renderDialog(renderer);

        fireEvent.click(dialog.getByText('dialog.confirm'));

        expect(mutation).toHaveBeenCalledTimes(1);
        expect(mutation).toHaveBeenCalledWith({variables: {path: '/sites/digitall/home'}});
    });

    it('does NOT trigger the mutation when Cancel is clicked', () => {
        const mutation = vi.fn(() => Promise.resolve({data: {}}));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        const dialog = renderDialog(renderer);

        fireEvent.click(dialog.getByText('dialog.cancel'));

        expect(mutation).not.toHaveBeenCalled();
        // Cancel only closes the dialog.
        expect(renderer.setProperties).toHaveBeenCalledWith('forcePublishAllDialog', {isOpen: false});
    });

    it('does NOT trigger the mutation when the dialog requests close (Escape/backdrop)', () => {
        const mutation = vi.fn(() => Promise.resolve({data: {}}));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        // OnClose is the pure cancel handler wired to the Dialog onClose.
        renderer.getProps().onClose();

        expect(mutation).not.toHaveBeenCalled();
    });

    it('shows error and does not report success when the mutation returns errors', async () => {
        const mutation = vi.fn(() => Promise.resolve({errors: [{message: 'boom'}]}));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        await renderer.getProps().onConfirm();

        // Error status was set...
        expect(renderer.setProperties).toHaveBeenCalledWith('forcePublishAllDialog', {status: 'error', isLoading: false});
        // ...and success (which would close the dialog) was never reported.
        const successCall = renderer.setProperties.mock.calls.find(
            ([, patch]) => patch && patch.status === 'success'
        );
        expect(successCall).toBeUndefined();
    });

    it('shows error and does not report success when the mutation rejects', async () => {
        const mutation = vi.fn(() => Promise.reject(new Error('network')));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        await renderer.getProps().onConfirm();

        expect(renderer.setProperties).toHaveBeenCalledWith('forcePublishAllDialog', {status: 'error', isLoading: false});
        const successCall = renderer.setProperties.mock.calls.find(
            ([, patch]) => patch && patch.status === 'success'
        );
        expect(successCall).toBeUndefined();
    });

    it('reports success after a successful mutation', async () => {
        const mutation = vi.fn(() => Promise.resolve({data: {jcr: {mutateNode: {forcePublish: true}}}}));
        useMutation.mockReturnValue([mutation, {loading: false}]);
        const renderer = buildRenderer();

        renderAction(renderer);
        await renderer.getProps().onConfirm();

        const successCall = renderer.setProperties.mock.calls.find(
            ([, patch]) => patch && patch.status === 'success'
        );
        expect(successCall).toBeDefined();
    });
});
