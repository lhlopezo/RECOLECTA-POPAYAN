import crypto from 'node:crypto';
import { Router } from 'express';
import { usabilityEvaluationSchema } from '../lib/validation.ts';
import { readJsonStore, writeJsonStore } from '../lib/persistent-store.ts';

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
export const usabilityRouter = Router();

usabilityRouter.get('/evaluations', async (_req, res) => {
  try {
    const evaluations = await readJsonStore<StoredEvaluation[]>(FILE, []);
    const total = evaluations.length;
    const avgDurationSeconds = total
      ? Math.round(evaluations.reduce((sum, item) => sum + item.durationSeconds, 0) / total)
      : 0;
    const avgEaseScore = total
      ? Number((evaluations.reduce((sum, item) => sum + item.easeScore, 0) / total).toFixed(2))
      : 0;
    res.json({ evaluations: [...evaluations].reverse(), summary: { total, avgDurationSeconds, avgEaseScore } });
  } catch (error) {
    console.error('Error leyendo evaluaciones:', error);
    res.status(500).json({ error: 'No fue posible leer las evaluaciones guardadas.' });
  }
});

usabilityRouter.post('/evaluations', async (req, res) => {
  const parsed = usabilityEvaluationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos de evaluación inválidos.' });
  }
  try {
    const evaluations = await readJsonStore<StoredEvaluation[]>(FILE, []);
    const evaluation: StoredEvaluation = {
      id: crypto.randomUUID(),
      ...parsed.data,
      sectorTested: parsed.data.sectorTested || null,
      comments: parsed.data.comments || null,
      createdAt: new Date().toISOString(),
    };
    evaluations.push(evaluation);
    await writeJsonStore(FILE, evaluations);
    res.status(201).json({ evaluation, message: 'Evaluación guardada en el almacenamiento local del proyecto.' });
  } catch (error) {
    console.error('Error guardando evaluación:', error);
    res.status(500).json({ error: 'No fue posible guardar la evaluación en el archivo local.' });
  }
});
