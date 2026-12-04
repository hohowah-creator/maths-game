import { expect, test } from '@playwright/test';

function contrastRatio(foreground, background) {
  const luminance = color => {
    const channels = color.match(/\d+/g).slice(0, 3).map(Number).map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test('student can switch language, enter practice, and open a scaffold hint', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await expect(page.locator('#login-gate')).toBeVisible();
  await expect(page.locator('#game-shell')).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
  await page.locator('#gate-guest-btn').click();
  await expect(page.locator('#login-gate')).toBeHidden();
  await expect(page.locator('#game-shell')).toBeVisible();
  await expect(page.locator('#app [data-isl]')).toHaveCount(13);
  await expect(page.locator('#btn-lang')).toHaveText('繁中');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
  await expect(page.locator('#nav-bar [data-tab]').first()).toHaveCSS('min-height', '48px');

  await page.locator('#btn-lang').click();
  await expect(page.locator('#btn-lang')).toHaveText('EN');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-HK');
  await page.locator('#btn-lang').click();
  await expect(page.locator('#btn-lang')).toHaveText('繁中');

  await page.locator('#app [data-isl="m1"]').click();
  await expect(page.locator('.practice-question-card')).toBeVisible();
  await expect(page.locator('.practice-tier-bar [data-tier]')).toHaveCount(3);
  await expect(page.locator('.practice-tier-bar [data-tier="2"]')).toHaveClass(/is-locked/);
  const modeToggle = page.locator('#b-kp');
  if (await modeToggle.isVisible()) await modeToggle.click();
  await expect(page.locator('.practice-answer')).toHaveCount(4);

  const paperStyles = await page.locator('.practice-question-card').evaluate(card => {
    const question = getComputedStyle(card.querySelector('.practice-question-text'));
    const answer = card.querySelector('.practice-answer');
    const answerStyles = getComputedStyle(answer);
    const disabled = document.createElement('button');
    disabled.className = 'sky-btn';
    disabled.disabled = true;
    card.append(disabled);
    const disabledStyles = getComputedStyle(disabled);
    const result = {
      surface: getComputedStyle(card).backgroundColor,
      questionInk: question.color,
      answerInk: answerStyles.color,
      answerHeight: answer.getBoundingClientRect().height,
      disabledInk: disabledStyles.color,
      disabledSurface: disabledStyles.backgroundColor
    };
    disabled.remove();
    return result;
  });
  expect(paperStyles.surface).toBe('rgb(252, 249, 242)');
  expect(contrastRatio(paperStyles.questionInk, paperStyles.surface)).toBeGreaterThanOrEqual(4.5);
  expect(paperStyles.answerHeight).toBeGreaterThanOrEqual(56);
  expect(contrastRatio(paperStyles.answerInk, 'rgb(232, 237, 245)')).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(paperStyles.disabledInk, paperStyles.disabledSurface)).toBeGreaterThanOrEqual(4.5);

  await page.locator('#practice-hint').click();
  await expect(page.locator('.practice-question-card h3')).toContainText('Tier 1: Focus on the question');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);

  await page.locator('#b-map').click();
  await expect(page.locator('#app [data-isl]')).toHaveCount(13);
  expect(pageErrors).toEqual([]);
});

test('teacher dashboard rejects an incorrect PIN with a visible message', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/teacher.html');
  await expect(page.locator('#pin-form')).toBeVisible();
  await page.locator('#teacher-pin').fill('0000');
  await page.locator('#teacher-pin').press('Enter');
  await expect(page.getByRole('alert')).toContainText('PIN 碼不正確');
  expect(pageErrors).toEqual([]);
});

test('student login rejects invalid credentials and accepts P4 account', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await expect(page.locator('#login-gate')).toBeVisible();

  await page.locator('#gate-ac').fill('s2023129');
  await page.locator('#gate-pw').fill('wrongpass');
  await page.locator('#gate-stu-btn').click();
  await expect(page.locator('#gate-err')).toBeVisible();
  await expect(page.locator('#game-shell')).toBeHidden();

  await page.locator('#gate-pw').fill('Twss4529');
  await page.locator('#gate-stu-btn').click();
  await expect(page.locator('#game-shell')).toBeVisible();
  await expect(page.locator('#hud-auth-pill')).toContainText('4A');
  await expect(page.locator('#hud-auth-pill')).toContainText('CHAN HAY SEN');

  await page.locator('#btn-logout').click();
  await expect(page.locator('#login-gate')).toBeVisible();
  await expect(page.locator('#game-shell')).toBeHidden();
  expect(pageErrors).toEqual([]);
});
