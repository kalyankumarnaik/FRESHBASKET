import { expect, test } from '@playwright/test';

test.describe('FreshBasket Customer Storefront', () => {
  test('renders homepage hero, tagline, and primary navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Fresh from Farm.')).toBeVisible();
    await expect(page.getByText('Fast to Home.')).toBeVisible();
    await expect(page.getByRole('link', { name: /Shop Fresh Produce/i })).toBeVisible();
  });

  test('navigates to catalogue and AI Basket Helper', async ({ page }) => {
    await page.goto('/products');
    await expect(page.getByRole('heading', { name: /All Fresh Produce/i })).toBeVisible();

    await page.goto('/assistant');
    await expect(page.getByRole('heading', { name: /FreshBasket AI Basket Helper/i })).toBeVisible();
  });
});
