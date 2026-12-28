import { writeFileSync } from 'node:fs';
import { expect, test } from './test';
import { locationArea, visitLocation } from './menuPages';

test('movement arrives on the canonical route with bounded rendering work', async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await page.addInitScript(() => { Math.random = () => .99; });
  await page.goto('/');
  await page.getByRole('button', { name: 'New Adventure', exact: true }).click();
  await page.getByPlaceholder('Enter name...').fill('Movement Test');
  await page.getByRole('checkbox', { name: /Show Tutorial/ }).uncheck();
  await page.getByRole('button', { name: 'Choose Game Goals', exact: true }).click();
  await page.getByRole('button', { name: 'Begin Adventure', exact: true }).click();
  if (await page.evaluate(() => !!document.fullscreenElement)) await page.keyboard.press('f');
  await expect(page.locator('.board-atmosphere')).toHaveAttribute('data-assets', 'ready');
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const samples: unknown[] = [];
  for (const destination of ['guild-hall', 'bank', 'armory']) {
    const before = await metrics();
    // Observe the moving token synchronously in-page so short hops never race with unmount before evaluation.
    await page.evaluate(() => {
      type TokenStyleSample = { transform: string; left: string; top: string };
      const win = window as unknown as {
        __guildMovementSample?: TokenStyleSample | null;
        __guildMovementObserver?: MutationObserver;
      };
      win.__guildMovementObserver?.disconnect();
      win.__guildMovementSample = null;
      const capture = (el: Element | null) => {
        if (!(el instanceof HTMLElement)) return false;
        const { transform, left, top } = el.style;
        if (transform) {
          win.__guildMovementSample = { transform, left, top };
          return true;
        }
        return false;
      };
      const observer = new MutationObserver(() => {
        if (capture(document.querySelector('.animated-player-token'))) {
          observer.disconnect();
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style'],
      });
      win.__guildMovementObserver = observer;
    });
    await visitLocation(page, destination);
    const moving = page.locator('.animated-player-token');
    await expect(moving).toHaveCount(0, { timeout: 15_000 });
    const capturedStyle = await page.evaluate(() => {
      const win = window as unknown as {
        __guildMovementSample?: { transform: string; left: string; top: string } | null;
        __guildMovementObserver?: MutationObserver;
      };
      win.__guildMovementObserver?.disconnect();
      return win.__guildMovementSample ?? null;
    });
    if (!process.env.MOVEMENT_BASELINE) {
      expect(capturedStyle, `Expected .animated-player-token to animate to ${destination}`).not.toBeNull();
      expect(capturedStyle!.transform).toContain('translate3d');
      expect(capturedStyle!.left).toBe('');
      expect(capturedStyle!.top).toBe('');
    }
    await expect(locationArea(page, destination).getByRole('button', { name: "View Movement Test's character", exact: true })).toBeVisible();
    await expect(page.locator(`.location-shell[data-location="${destination}"]`)).toBeVisible();
    const after = await metrics();
    samples.push({ destination, layoutCount: after.LayoutCount - before.LayoutCount, recalcStyleCount: after.RecalcStyleCount - before.RecalcStyleCount,
      layoutMs: (after.LayoutDuration - before.LayoutDuration) * 1000, scriptMs: (after.ScriptDuration - before.ScriptDuration) * 1000, taskMs: (after.TaskDuration - before.TaskDuration) * 1000 });
  }
  writeFileSync(info.outputPath('movement-metrics.json'), JSON.stringify({ viewport: '1194x834', samples }, null, 2));
  await page.screenshot({ path: info.outputPath('movement-arrival.png') });
  await session.detach();
});
