import { Router } from 'express';
import { z } from 'zod';
import {
  getPublicSectorDetail,
  getPublicSectorsOverview,
  searchPublicLocations,
} from '../db/repository.ts';
import {
  haversineDistanceKm,
  isPointInGeoJsonPolygon,
  isWithinPopayanArea,
} from '../lib/geo.ts';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'recolecta-popayan' });
});

publicRouter.get('/sectors', async (_req, res) => {
  try {
    const data = await getPublicSectorsOverview();
    res.json({ sectors: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(500).json({ error: message });
  }
});

publicRouter.get('/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    return res.json({ neighborhoods: [], sectors: [] });
  }
  if (q.length > 100) {
    return res.status(400).json({ error: 'La búsqueda excede el límite de caracteres.' });
  }

  try {
    const results = await searchPublicLocations(q);
    res.json(results);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(500).json({ error: message });
  }
});

publicRouter.get('/sectors/:id', async (req, res) => {
  const sectorId = Number(req.params.id);
  if (!Number.isInteger(sectorId) || sectorId <= 0) {
    return res.status(400).json({ error: 'Identificador de sector inválido.' });
  }

  try {
    const detail = await getPublicSectorDetail(sectorId);
    if (!detail) {
      return res.status(404).json({ error: 'Sector no encontrado o inactivo.' });
    }
    res.json(detail);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(500).json({ error: message });
  }
});

const locateSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

publicRouter.post('/locate', async (req, res) => {
  const parsed = locateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Coordenadas inválidas.' });
  }

  const { lat, lng } = parsed.data;
  if (!isWithinPopayanArea(lat, lng)) {
    return res.json({
      matched: false,
      outsideArea: true,
      message:
        'Las coordenadas proporcionadas están fuera del área urbana de referencia de Popayán. Por favor utiliza la búsqueda manual por barrio o sector.',
    });
  }

  try {
    // No se almacenan coordenadas del ciudadano en BD ni logs
    const sectorsList = await getPublicSectorsOverview();
    const withGeometry = sectorsList.filter((s) => s.geometry !== null);

    // 1. Coincidencia exacta por polígono
    for (const sector of withGeometry) {
      const geom = sector.geometry!;
      if (
        geom.geometryType === 'Polygon' &&
        geom.geojson.type === 'Polygon' &&
        isPointInGeoJsonPolygon(lat, lng, geom.geojson.coordinates as number[][][])
      ) {
        return res.json({
          matched: true,
          matchType: 'polygon',
          sectorId: sector.id,
          sectorName: sector.name,
          isDemo: sector.isDemo,
        });
      }
    }

    // 2. Proximidad a centroide disponible (máximo 2.5 km)
    let nearest: { sector: (typeof withGeometry)[number]; distKm: number } | null = null;
    for (const sector of withGeometry) {
      const geom = sector.geometry!;
      const distKm = haversineDistanceKm(lat, lng, geom.centroidLat, geom.centroidLng);
      if (distKm <= 2.5 && (!nearest || distKm < nearest.distKm)) {
        nearest = { sector, distKm };
      }
    }

    if (nearest) {
      return res.json({
        matched: true,
        matchType: 'nearest_centroid',
        distanceKm: Number(nearest.distKm.toFixed(2)),
        sectorId: nearest.sector.id,
        sectorName: nearest.sector.name,
        isDemo: nearest.sector.isDemo,
      });
    }

    return res.json({
      matched: false,
      outsideArea: false,
      message:
        'No se encontró un sector con cartografía confirmada en tu ubicación exacta. Selecciona tu barrio o sector manualmente.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(500).json({ error: message });
  }
});
