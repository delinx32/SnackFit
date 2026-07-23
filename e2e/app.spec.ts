import { test, expect } from '@playwright/test';

test.describe('SnackFit App', () => {
  test('should load the app with header', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.header-logo')).toHaveText('🥗 SnackFit');
  });

  test('should display workout tabs', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tabs-row')).toBeVisible();
    const tabs = page.locator('.tab-btn');
    await expect(tabs).toHaveCount(3); // Workout A, B, C
  });

  test('should show exercise cards for Workout A', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.exercise-card');
    await expect(cards.first()).toBeVisible();
  });

  test('should toggle a set checkbox', async ({ page }) => {
    await page.goto('/');
    const firstSet = page.locator('.set-check').first();
    await expect(firstSet).toBeVisible();

    // Click to check
    await firstSet.click();
    await expect(firstSet).toHaveClass(/checked/);

    // Click to uncheck
    await firstSet.click();
    await expect(firstSet).not.toHaveClass(/checked/);
  });

  test('should show progress bar', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.progress-section')).toBeVisible();
    await expect(page.locator('.progress-count')).toBeVisible();
  });

  test('should switch between workout tabs', async ({ page }) => {
    await page.goto('/');

    // Click Workout B
    await page.locator('.tab-btn').nth(1).click();
    await expect(page.locator('.tab-btn').nth(1)).toHaveClass(/active/);

    // Click Workout C
    await page.locator('.tab-btn').nth(2).click();
    await expect(page.locator('.tab-btn').nth(2)).toHaveClass(/active/);
  });

  test('should have working theme toggle', async ({ page }) => {
    await page.goto('/');
    const themeBtn = page.locator('.icon-btn').last();
    await expect(themeBtn).toBeVisible();

    // Click to toggle theme
    await themeBtn.click();
    const theme = await page.locator('html').getAttribute('data-theme');
    expect(['dark', 'light']).toContain(theme);
  });

  test('should show history/charts page', async ({ page }) => {
    await page.goto('/');

    // Click history button (📊)
    await page.locator('.icon-btn').first().click();

    // Should show streak and chart sections
    await expect(page.locator('.charts-section')).toBeVisible();
    await expect(page.locator('.streak-container')).toBeVisible();
  });
});
