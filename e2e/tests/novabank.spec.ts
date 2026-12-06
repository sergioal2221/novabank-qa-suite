import { test, expect } from '../fixtures/novabank.fixture';

test.describe('NovaBank E2E', () => {
  test('E2E-01: Login con credenciales inválidas muestra alerta de error', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('cliente@novabank.com', 'ClaveIncorrecta999');

    await expect(loginPage.feedbackAlert).toBeVisible();
    await expect(loginPage.feedbackAlert).toHaveClass(/error/);
  });

  test('E2E-02: Cliente autenticado ve su saldo pero no el botón de Auditoría Admin', async ({ customerDashboard }) => {
    await expect(customerDashboard.balanceValue).toBeVisible();
    await expect(customerDashboard.logoutButton).toBeVisible();
    await expect(customerDashboard.auditButton).toBeHidden();
  });

  test('E2E-03: Administrador autenticado ve el botón de Auditoría Admin', async ({ loginPage, dashboardPage, page }) => {
    await loginPage.goto();
    await loginPage.login('admin@novabank.com', 'Admin123!');

    await expect(page.getByText(/^Hola,/)).toBeVisible();
    await expect(dashboardPage.auditButton).toBeVisible();
  });

  test('E2E-04: Transferencia actualiza historial y descuenta saldo en pantalla (Bug #3)', async ({ customerDashboard }) => {
    const initialBalance = await customerDashboard.getBalanceNumber();
    const transferAmount = 50;
    const concept = `Pago E2E ${Date.now()}`;

    await customerDashboard.makeTransfer('NB-5500', transferAmount, concept);

    await expect(customerDashboard.feedbackAlert).toContainText('Transferencia realizada con éxito');
    await expect(customerDashboard.transfersTable).toContainText(concept);

    const expectedBalance = `$${(initialBalance - transferAmount).toFixed(2)}`;
    await expect(customerDashboard.balanceValue).toHaveText(expectedBalance);
  });
});