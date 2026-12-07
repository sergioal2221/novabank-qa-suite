import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';

type NovaBankFixtures = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  customerDashboard: DashboardPage;
};

export const test = base.extend<NovaBankFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },

  customerDashboard: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login('cliente@novabank.com', 'Cliente123!');
    await expect(page.getByText(/^Hola,/)).toBeVisible();

    await use(dashboardPage);
  },
});

export { expect };