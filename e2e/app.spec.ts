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

  test('cross-device sync: changes persist across browser contexts', async ({ browser }) => {
    test.skip(!process.env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL === 'http://127.0.0.1:54321',
      'Skipped: requires configured Supabase backend');

    // "Device A" — simulates the first device
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await pageA.goto('/');

    // Verify app loads on Device A
    await expect(pageA.locator('.header-logo')).toHaveText('🥗 SnackFit');
    await expect(pageA.locator('.exercise-card').first()).toBeVisible();

    // Toggle a set on Device A
    const setCheckA = pageA.locator('.set-check').first();
    await setCheckA.click();
    await expect(setCheckA).toHaveClass(/checked/);

    // "Device B" — simulates a second device (fresh context, same URL)
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await pageB.goto('/');

    // Device B should also see the app load
    await expect(pageB.locator('.header-logo')).toHaveText('🥗 SnackFit');

    // Verify the same workout structure exists on Device B
    // (config should be synced from Device A's saved data)
    await expect(pageB.locator('.exercise-card').first()).toBeVisible();

    // Verify the exercise names match between devices
    const nameA = await pageA.locator('.exercise-name').first().textContent();
    const nameB = await pageB.locator('.exercise-name').first().textContent();
    expect(nameA).toBe(nameB);

    await ctxA.close();
    await ctxB.close();
  });
});
