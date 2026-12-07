import { expect, test } from '@playwright/test';

test.describe('RECOLECTA POPAYÁN — Navegación y Portal Ciudadano', () => {
  test('carga portal ciudadano, busca comuna y muestra horarios oficiales', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByAltText('RECOLECTA POPAYÁN').first()).toBeVisible();
    await expect(
      page.getByPlaceholder('Ej. Parque Caldas, La Esmeralda, Comuna 7, Alfonso López...')
    ).toBeVisible();

    const select = page.locator('#manual-sector-select');
    await expect(select).toBeVisible();
    const optionsCount = await select.locator('option').count();
    expect(optionsCount).toBeGreaterThan(10);

    await select.selectOption({ index: 1 });
    await expect(page.getByText('Consultar otro sector')).toBeVisible();
  });

  test('navega al panel de evaluación ciudadana y administración', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Evaluación Ciudadana' }).click();
    await expect(
      page.getByText('Evaluación de Experiencia Ciudadana y Calidad del Servicio')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Administración' }).click();
    await expect(
      page.getByText('Módulo Protegido de Administración')
    ).toBeVisible();
  });
});
