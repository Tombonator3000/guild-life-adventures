import { openMenuPage, rotatePhoneToLandscape, selectLocationService } from './menuPages';
import { expect, test } from './test';

for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 720 }]) {
  test(`plans and banks without paging at ${viewport.width}x${viewport.height}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => { Math.random = () => .99; });
    await page.goto('/');
    await page.getByRole('button', { name: 'New Adventure', exact: true }).click();
    await page.getByPlaceholder('Enter name...').fill('Week Planner');
    await page.getByRole('checkbox', { name: /Show Tutorial/ }).uncheck();
    await page.getByRole('button', { name: 'Choose Game Goals', exact: true }).click();
    await page.getByRole('button', { name: 'Begin Adventure', exact: true }).click();
    if (await page.evaluate(() => !!document.fullscreenElement)) await page.keyboard.press('f');
    await rotatePhoneToLandscape(page);
    await expect(page.getByRole('region', { name: 'This Week' })).toBeVisible();
    // On a phone the overview scrolls inside the board's center frame.
    const career = page.locator('.resource-overview .goal-overview').getByText('Career', { exact: true });
    await openMenuPage(page, career);
    await expect(career).toBeInViewport();
    await page.screenshot({ path: info.outputPath('this-week.png') });
    if (viewport.width < 1024) {
      // Phones give the full unobstructed landscape area below the HUD to the board.
      const screen = page.viewportSize()!;
      await expect.poll(async () => {
        const [r, hud] = await Promise.all([
          page.locator('[data-board-art]').boundingBox(),
          page.locator('.mobile-hud').boundingBox(),
        ]);
        if (!r || !hud) return -1;
        return Math.min(r.width - screen.width, r.y + r.height - screen.height, r.y - (hud.y + hud.height));
      }).toBeGreaterThanOrEqual(-1);
    }
    await page.locator('[data-zone-id="bank"]').click();
    const deposit = page.getByRole('button', { name: 'Deposit 50 Gold' });
    await expect(deposit).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Next menu page' })).toHaveCount(0);
    for (const action of [deposit, page.getByRole('button', { name: 'Withdraw 50 Gold' })]) {
      await openMenuPage(page, action);
      const inside = await action.evaluate(el => {
        const r = el.getBoundingClientRect(), panel = el.closest('.location-content')!.getBoundingClientRect();
        return r.top >= panel.top && r.bottom <= panel.bottom && r.left >= panel.left && r.right <= panel.right;
      });
      expect(inside).toBe(true);
    }
    await deposit.click();
    await page.getByRole('button', { name: 'Withdraw 50 Gold' }).click();
    await page.screenshot({ path: info.outputPath('bank-actions.png') });
    await selectLocationService(page, 'The Broker');
    await page.getByLabel('Broker company').selectOption('crown-bonds');
    await page.getByRole('button', { name: /^Buy 1/ }).click();
    await expect(page.getByRole('button', { name: /^Sell 1/ })).toBeEnabled();
    await page.getByRole('button', { name: /^Sell 1/ }).click();
    await page.screenshot({ path: info.outputPath('broker-actions.png') });
    await selectLocationService(page, 'Loans');
    await expect(page.getByRole('button', { name:'Borrow 100g' })).toBeDisabled();
    await expect(page.getByRole('region', { name:'Bank loans' })).toContainText('shifts first');
    await expect(page.getByRole('region', { name:'Bank loans' })).not.toContainText('Sold 1');
    await page.screenshot({ path:info.outputPath('bank-loans.png') });
    await selectLocationService(page, 'Overview');
    await expect(page.getByRole('region', { name:'Financial overview' })).toContainText('Total wealth');
    await page.screenshot({ path:info.outputPath('bank-overview.png') });
  });
}
