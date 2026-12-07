import { type Locator, type Page } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly balanceValue: Locator;
  readonly logoutButton: Locator;
  readonly auditButton: Locator;
  readonly toAccountInput: Locator;
  readonly amountInput: Locator;
  readonly conceptInput: Locator;
  readonly transferButton: Locator;
  readonly feedbackAlert: Locator;
  readonly transfersTable: Locator;

  constructor(page: Page) {
    this.page = page;
    this.balanceValue = page.getByTestId('account-balance');
    this.logoutButton = page.getByRole('button', { name: 'Cerrar sesión' });
    this.auditButton = page.getByRole('button', { name: 'Cargar Auditoría Admin' });
    this.toAccountInput = page.getByLabel('Cuenta destino');
    this.amountInput = page.getByLabel('Monto (USD)');
    this.conceptInput = page.getByLabel('Concepto');
    this.transferButton = page.getByRole('button', { name: 'Enviar transferencia' });
    this.feedbackAlert = page.getByRole('alert');
    this.transfersTable = page.getByRole('table', { name: 'Historial de transferencias' });
  }

  async makeTransfer(toAccount: string, amount: number, concept: string) {
    await this.toAccountInput.fill(toAccount);
    await this.amountInput.fill(String(amount));
    await this.conceptInput.fill(concept);
    await this.transferButton.click();
  }

  async getBalanceNumber(): Promise<number> {
    const rawText = (await this.balanceValue.textContent()) ?? '$0';
    return Number(rawText.replace(/[^0-9.-]+/g, ''));
  }
}