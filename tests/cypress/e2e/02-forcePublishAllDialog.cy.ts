import {DocumentNode} from 'graphql';
import {addNode, deleteNode, waitAllJobsFinished} from '@jahia/cypress';

/**
 * The jContent UI of the module: the "Force Publish All" entry of the publish menu and its
 * confirmation dialog (a moonstone Modal since the Vite migration, formerly a Material-UI Dialog).
 */
describe('Force Publish All dialog', () => {
    const siteKey = 'digitall';
    const pageName = 'force-publish-all-ui';
    const pagePath = `/sites/${siteKey}/home/${pageName}`;
    const dialog = '[data-cm-role="force-publish-dialog"]';

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const getNode: DocumentNode = require('graphql-tag/loader!../fixtures/graphql/query/getNode.graphql');

    const isInLive = () =>
        cy
            .apollo({query: getNode, variables: {path: pagePath, workspace: 'LIVE'}, errorPolicy: 'ignore'})
            .then((res: {data?: {jcr?: {nodeByPath?: {uuid: string} | null}}}) => Boolean(res?.data?.jcr?.nodeByPath?.uuid));

    // The page may be missing from either workspace: a failed deletion there is expected
    const deletePage = () => {
        deleteNode(pagePath, 'EDIT', {errorPolicy: 'all'});
        deleteNode(pagePath, 'LIVE', {errorPolicy: 'all'});
    };

    const openDialog = () => {
        cy.visit(`/jahia/jcontent/${siteKey}/en/pages/home/${pageName}`);
        cy.get('[data-sel-role="publishMenu"]').click();
        cy.get('.moonstone-menuItem[data-sel-role="forcePublishAll"]').should('contain.text', 'Force Publish All').click();
        cy.get(dialog).should('be.visible');
    };

    before(() => {
        cy.login();
        // Start from a page that exists in EDIT only, even after an interrupted run
        deletePage();
        addNode({
            parentPathOrId: `/sites/${siteKey}/home`,
            name: pageName,
            primaryNodeType: 'jnt:page',
            properties: [
                {name: 'jcr:title', value: 'Force Publish All UI', language: 'en'},
                {name: 'j:templateName', value: 'simple'}
            ]
        });
    });

    // Every GraphQL forcePublish call the UI makes is counted, to prove Cancel and Escape send none
    let forcePublishCalls = 0;
    const expectNoForcePublishCall = () => cy.then(() => expect(forcePublishCalls, 'forcePublish calls').to.eq(0));

    beforeEach(() => {
        cy.login();
        forcePublishCalls = 0;
        cy.intercept('POST', '**/modules/graphql', req => {
            // The body is one operation or a batch of them: look for the mutation field in either
            if (JSON.stringify(req.body).includes('forcePublish')) {
                forcePublishCalls += 1;
                req.alias = 'forcePublish';
            }
        });
    });

    after(() => {
        cy.login();
        deletePage();
    });

    it('opens a translated confirmation dialog from the publish menu', () => {
        openDialog();
        cy.get(dialog).should('have.attr', 'role', 'alertdialog');
        cy.get(dialog).find('#force-publish-all-title').should('have.text', 'Force Publish All');
        cy.get(dialog).should('contain.text', 'This will force-publish the selected path and ALL its descendants.');
        cy.get(dialog).find('#force-publish-all-path').should('have.text', `Selected path: ${pagePath}`);
        // The moonstone footer renders Cancel first, then the accent confirmation button
        cy.get(dialog)
            .find('footer button')
            .should('have.length', 2)
            .then($buttons => {
                expect($buttons.eq(0)).to.have.text('Cancel');
                expect($buttons.eq(1)).to.have.text('Force Publish');
                expect($buttons.eq(1)).to.have.attr('data-cm-role', 'force-publish-button');
            });
    });

    it('closes without publishing on Cancel', () => {
        openDialog();
        cy.get(dialog).contains('button', 'Cancel').click();
        cy.get(dialog).should('not.exist');
        expectNoForcePublishCall();
        isInLive().should('eq', false);
    });

    it('closes without publishing on Escape', () => {
        openDialog();
        cy.get('body').type('{esc}');
        cy.get(dialog).should('not.exist');
        expectNoForcePublishCall();
        isInLive().should('eq', false);
    });

    it('publishes the page and closes on confirmation', () => {
        openDialog();
        cy.get(dialog).find('[data-cm-role="force-publish-button"]').click();
        cy.wait('@forcePublish').its('response.body').then(body => {
            const results = Array.isArray(body) ? body : [body];
            expect(results.some(r => r?.data?.jcr?.mutateNode?.forcePublish === true), 'forcePublish result').to.eq(true);
        });
        cy.get(dialog).should('not.exist');
        // The publication runs as a background job
        waitAllJobsFinished('Force publication of the UI test page still running', 60000);
        isInLive().should('eq', true);
    });
});
