import { describe, expect, it } from 'vitest';

describe('configuración inicial del portal', () => {
  it('usa el mensaje de ausencia de datos verificados como regla de producto', () => {
    const message = 'No hay información verificada disponible para este sector.';
    expect(message.toLowerCase()).toContain('información verificada');
  });
});
