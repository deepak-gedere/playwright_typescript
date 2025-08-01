import { test, expect } from '@playwright/test';
import { LoginPage } from '@loginPage';

test.describe('Login Functionality', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('should allow a user to log in with valid credentials', async ({ page }) => {
    await loginPage.login('yil-adm77@cormsquare.com', 'Admin@123');
    await expect(page).toHaveURL('/Analytics/Dashboards/DashboardHomePage'); // Check if redirected to inventory page
  });

  test('should show an error message with invalid credentials', async ({ page }) => {
    await loginPage.login('yil-adm@cormsquare.com', 'Admin@321');
    await expect(page).toHaveURL('/Identity/Account/Login');
  });

});