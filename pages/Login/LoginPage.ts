import { Page, Locator, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator; // Declare the property

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.locator('#Input_Email');
    this.passwordInput = page.locator('#Input_Password');
    this.loginButton = page.locator('#login-submit');
    this.errorMessage = page.locator('.validation-summary-errors'); // <--- Initialize it here
    // Or, if your error message has a different selector, use that.
    // Common selectors for error messages:
    // page.locator('.error-message');
    // page.locator('#error-message-id');
    // page.locator('[data-test-id="error-text"]');
  }

  async goto() {
    await this.page.goto('/Identity/Account/Login');
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  // You might want a method to check the error message
  async getErrorMessage(): Promise<string | null> {
    return this.errorMessage.textContent();
  }

  async expectErrorMessage(expectedMessage: string) {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(expectedMessage);
  }
}