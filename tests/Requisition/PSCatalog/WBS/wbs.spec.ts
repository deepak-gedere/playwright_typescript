import { test, expect, Page } from '@playwright/test';
import { LoginPage } from '@loginPage';
import { RequisitionPage } from '@requisitionPages/PSCatalog/RequisitionPage';

test.describe('PR WBS Functionality', () => {
    let loginPage: LoginPage;
    let requisitionPage: RequisitionPage;

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        requisitionPage = new RequisitionPage(page);
        await loginPage.goto();
    });

    test('dropdown should contain only the wbs of the selected project', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsDropdownResultsValidation();
    });

    test('searching by wbs code should display only the matching wbs', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsSearchFunction();
    });

    test('searching by wbs code should display only the matching wbs and selecting the wbs', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsIdSearchFunction();
    });

    test('displays validation error when wbs field is left empty', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsCheckEmptyValidation();
    });

    test('wbs dropdown should be empty if project is not selected', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsWithoutProjectSelectedValidation();
    });

    test('clearing the field should erase the selected wbs', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsClearFunction();
    });

    test('clearing the project should erase the selected wbs', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsProjectClearFunction();
    });

    test('wbs details popup should display the correct project details', async ({ page }) => {
        await gotoCreatePage(page);
        await requisitionPage.wbsDetailsPopupValidation();
    });

    async function gotoCreatePage(page: Page) {
        await loginPage.login('yil-adm77@cormsquare.com', 'Admin@123');
        await expect(page).toHaveURL('/Analytics/Dashboards/DashboardHomePage');
        await requisitionPage.gotoPSCatalogCreate();
    }

});