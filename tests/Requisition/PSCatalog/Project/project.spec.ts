import { test, expect, Page } from '@playwright/test';
import { LoginPage } from '@loginPage';
import { RequisitionPage } from '@requisitionPages/PSCatalog/RequisitionPage.ts';

test.describe('PR Project Functionality', () => {
  let loginPage: LoginPage;
  let requisitionPage: RequisitionPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    requisitionPage = new RequisitionPage(page);
    await loginPage.goto();
  });

  test('displays validation error when project field is left empty', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectCheckEmptyValidation();
  });

  test('all dropdown results should contain the search parameter', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectSearchFunction();
  });

  test('searching by project code should display only the matching project and selecting the projectt', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectIdSearchFunction();
  });

  test('searching with an invalid keyword should not return any results', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectWrongSearchFunction();
  });

  test('clearing the field should erase the selected project', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectClearFunction();
  });

  test('project details popup should display the correct project details', async ({ page }) => {
    await gotoCreatePage(page);
    await requisitionPage.projectDetailsPopupValidation();
  });

  async function gotoCreatePage(page: Page) {
    await loginPage.login('yil-adm77@cormsquare.com', 'Admin@123');
    await expect(page).toHaveURL('/Analytics/Dashboards/DashboardHomePage');
    await requisitionPage.gotoPSCatalogCreate();
  }

});
