import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('homepage renders and health answers', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Cyber Portfolio' })).toBeVisible();

  const health = await request.get('/health');
  expect(health.status()).toBe(200);
  await expect(health.json()).resolves.toMatchObject({ status: 'ok' });
});

test('openapi spec is served and swagger ui renders', async ({ page, request }) => {
  const spec = await request.get('/api/openapi.json');
  expect(spec.status()).toBe(200);
  const body = (await spec.json()) as { openapi: string; paths: Record<string, unknown> };
  expect(body.openapi).toBe('3.1.0');
  expect(body.paths['/api/hello']).toBeDefined();

  await page.goto('/docs');
  await expect(page.locator('.swagger-ui .info .title')).toContainText('Cyber Portfolio API', {
    timeout: 15_000,
  });
  await expect(page.locator('.swagger-ui .opblock')).toHaveCount(5);
});

test('workbench demo reviews evidence and records an exception', async ({ page }) => {
  await page.goto('/workbench');
  await expect(page.getByRole('heading', { name: 'Control Evidence Workbench' })).toBeVisible();
  await expect(page.getByText('50%', { exact: true })).toBeVisible();

  await page
    .getByRole('button', { name: 'Accept evidence for Multi-factor authentication is enforced' })
    .click();
  await expect(page.getByText('63%', { exact: true })).toBeVisible();

  await page.getByLabel('Control', { exact: true }).selectOption('e8-patch-operating-systems');
  await page.getByLabel('Reason').fill('Vendor patch is delayed.');
  await page.getByLabel('Owner').fill('Oli Treadwell');
  await page.getByLabel('Expires').fill('2027-01-15');
  await page.getByRole('button', { name: 'Record exception' }).click();
  await expect(page.getByText('Vendor patch is delayed.', { exact: true })).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export bundle' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('evidence-bundle.json');
  const filePath = await download.path();
  expect(filePath).not.toBeNull();
  const exported = JSON.parse(await readFile(filePath as string, 'utf8')) as {
    manifest?: { algorithm?: string };
  };
  expect(exported.manifest?.algorithm).toBe('sha256');
});

test('verifier detects a tampered bundle and recovers with the clean sample', async ({ page }) => {
  await page.goto('/verifier');
  await expect(page.getByRole('heading', { name: 'Evidence Bundle Verifier' })).toBeVisible();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('Signed', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Simulate tamper' }).click();
  await expect(page.getByText('Invalid', { exact: true })).toBeVisible();
  await expect(page.getByText('CONTENT_HASH_MISMATCH', { exact: true })).toBeVisible();
  await expect(page.getByText('RECORD_DIGEST_MISMATCH', { exact: true })).toBeVisible();
  await expect(page.getByText('REPORT_DERIVATION_MISMATCH', { exact: true })).toBeVisible();
  await expect(page.getByText('SIGNATURE_INVALID', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Load clean sample' }).click();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('Signed', { exact: true })).toBeVisible();
  await expect(page.getByText('No issues found.', { exact: true })).toBeVisible();
});

test('mapping validator reports a broken crosswalk and recovers', async ({ page }) => {
  await page.goto('/mappings');
  await expect(page.getByRole('heading', { name: 'Control Mapping Validator' })).toBeVisible();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('PARTIAL_COVERAGE', { exact: true })).toBeVisible();
  await expect(page.getByText('ISO/IEC 27001:2022 Annex A', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Simulate broken mapping' }).click();
  await expect(page.getByText('Invalid', { exact: true })).toBeVisible();
  await expect(page.getByText('UNKNOWN_TARGET_CONTROL', { exact: true })).toBeVisible();
  await expect(page.getByText('MISSING_CONTROL_COVERAGE', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Load clean sample' }).click();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('PARTIAL_COVERAGE', { exact: true })).toBeVisible();
});

test('bundle comparator reports drift and shows an unchanged comparison', async ({ page }) => {
  await page.goto('/compare');
  await expect(page.getByRole('heading', { name: 'Evidence Bundle Comparator' })).toBeVisible();
  await expect(page.getByText('Changed', { exact: true })).toBeVisible();
  await expect(page.getByText('50% to 75%', { exact: true })).toBeVisible();
  await expect(page.getByText('fail to exception', { exact: true })).toBeVisible();
  await expect(page.getByText('demo-exception-os-patch', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Show unchanged' }).click();
  await expect(page.getByText('Unchanged', { exact: true })).toBeVisible();
  await expect(page.getByText('0 percentage points', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Load drift sample' }).click();
  await expect(page.getByText('Changed', { exact: true })).toBeVisible();
});

test('threat model validator reports broken trust links and recovers', async ({ page }) => {
  await page.goto('/threat-model');
  await expect(page.getByRole('heading', { name: 'Threat Model Validator' })).toBeVisible();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('8 mitigated, 1 accepted, 0 open', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Tampering', exact: true, level: 3 })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Simulate broken model' }).click();
  await expect(page.getByText('Invalid', { exact: true })).toBeVisible();
  await expect(page.getByText('UNKNOWN_ASSET_REFERENCE', { exact: true })).toBeVisible();
  await expect(page.getByText('EXPIRED_RISK_ACCEPTANCE', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Load clean sample' }).click();
  await expect(page.getByText('Valid', { exact: true })).toBeVisible();
  await expect(page.getByText('No issues found.', { exact: true })).toBeVisible();
});
