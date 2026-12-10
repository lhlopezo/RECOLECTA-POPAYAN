import crypto from 'node:crypto';
import { Router } from 'express';
import { usabilityEvaluationSchema } from '../lib/validation.ts';
import { readJsonStore, writeJsonStore } from '../lib/persistent-store.ts';
import { createRateLimiter } from '../middleware/rate-limit.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

type StoredEvaluation = {
  id: string;
  participantCode: string;
  sectorTested: string | null;
  task1FindSector: boolean;
  task2CheckSchedule: boolean;
  task3IdentifySource: boolean;
  task4InterpretMap: boolean;
  task5UnderstandMissingInfo: boolean;
  errorsCount: number;
  durationSeconds: number;
  easeScore: number;
  comments: string | null;
  createdAt: string;
};

const FILE = 'evaluaciones_ciudadanas.json';
let evaluationWriteQueue: Promise<void> = Promise.resolve();

function enqueueEvaluationWrite<T>(job: () => Promise<T>): Promise<T> {
  const result = evaluationWriteQueue.then(job, job);
  evaluationWriteQueue = result.then(() => undefined, () => undefined);
  return result;
}
export const usabilityRouter = Router();

const evaluationWriteRateLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: 'Se alcanzó el límite de evaluaciones desde esta conexión. Intenta más tarde.',
});

usabilityRouter.get('/evaluations', requireAuth, requireRole(['superadmin', 'editor', 'verificador', 'consulta']), async (_req, res) => {
  try {
    const evaluations = await readJsonStore<StoredEvaluation[]>(FILE, []);
    const total = evaluations.length;
    const avgDurationSeconds = total ? Math.round(evaluations.reduce((sum, item) => sum + item.durationSeconds, 0) / total) : 0;
    const avgEaseScore = total ? Number((evaluations.reduce((sum, item) => sum + item.easeScore, 0) / total).toFixed(2)) : 0;
    return res.json({ evaluations: [...evaluations].reverse(), summary: { total, avgDurationSeconds, avgEaseScore } });
  } catch (error) {
    console.error('Error leyendo evaluaciones:', error);
    return res.status(500).json({ error: 'No fue posible leer las evaluaciones guardadas.' });
  }
});

usabilityRouter.post('/evaluations', evaluationWriteRateLimit, async (req, res) => {
  const parsed = usabilityEvaluationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos de evaluación inválidos.' });
  try {
    const saved = await enqueueEvaluationWrite(async () => {
      const evaluations = await readJsonStore<StoredEvaluation[]>(FILE, []);
      if (evaluations.length >= 10000) throw new Error('EVALUATION_LIMIT_REACHED');
      const evaluation: StoredEvaluation = {
        id: crypto.randomUUID(), ...parsed.data,
        sectorTested: parsed.data.sectorTested || null,
        comments: parsed.data.comments || null,
        createdAt: new Date().toISOString(),
      };
      evaluations.push(evaluation);
      await writeJsonStore(FILE, evaluations);
      return { id: evaluation.id, createdAt: evaluation.createdAt };
    });
    return res.status(201).json({ evaluation: saved, message: 'Evaluación guardada correctamente.' });
  } catch (error) {
    if (error instanceof Error && error.message === 'EVALUATION_LIMIT_REACHED') {
      return res.status(429).json({ error: 'Se alcanzó el límite de evaluaciones almacenadas.' });
    }
    console.error('Error guardando evaluación:', error);
    return res.status(500).json({ error: 'No fue posible guardar la evaluación.' });
  }
});
