import { CheckCircle2, ClipboardCheck, Play, Square, Timer } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest, formatDateEs } from '../lib/api.ts';
import type { UsabilityEvaluationRecord } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';

export function UsabilityEvaluationView() {
  const { token } = useAuth();
  const [evaluations, setEvaluations] = useState<UsabilityEvaluationRecord[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    avgDurationSeconds: 0,
    avgEaseScore: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [historyRestricted, setHistoryRestricted] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Cronómetro de sesión de evaluación
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [participantCode, setParticipantCode] = useState('');
  const [sectorTested, setSectorTested] = useState('');
  const [task1, setTask1] = useState(false);
  const [task2, setTask2] = useState(false);
  const [task3, setTask3] = useState(false);
  const [task4, setTask4] = useState(false);
  const [task5, setTask5] = useState(false);
  const [errorsCount, setErrorsCount] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [easeScore, setEaseScore] = useState(4);
  const [comments, setComments] = useState('');

  const loadEvaluations = useCallback(async () => {
    if (!token) {
      setHistoryRestricted(true);
      setEvaluations([]);
      setSummary({ total: 0, avgDurationSeconds: 0, avgEaseScore: 0 });
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{
        evaluations: UsabilityEvaluationRecord[];
        summary: { total: number; avgDurationSeconds: number; avgEaseScore: number };
      }>('/api/usability/evaluations', { token });
      setHistoryRestricted(false);
      setEvaluations(res.evaluations);
      setSummary(res.summary);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'No fue posible cargar el historial.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvaluations();
  }, [loadEvaluations]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setElapsedSeconds((s) => {
        const next = s + 1;
        setDurationSeconds(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await apiRequest('/api/usability/evaluations', {
        method: 'POST',
        body: {
          participantCode,
          sectorTested: sectorTested || null,
          task1FindSector: task1,
          task2CheckSchedule: task2,
          task3IdentifySource: task3,
          task4InterpretMap: task4,
          task5UnderstandMissingInfo: task5,
          errorsCount,
          durationSeconds,
          easeScore,
          comments: comments || null,
        },
      });
      setMessage('Evaluación guardada correctamente en el almacenamiento local del proyecto.');
      setParticipantCode('');
      setComments('');
      setErrorsCount(0);
      setElapsedSeconds(0);
      setTimerRunning(false);
      if (token) await loadEvaluations();
      else setMessage('Evaluación guardada correctamente. El historial está reservado al personal autorizado.');
    } catch (err: unknown) {
      setMessage(
        err instanceof Error ? err.message : 'No fue posible guardar la evaluación.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-6 space-y-2">
        <p className="text-xs font-semibold text-[#4B7E66] dark:text-[#85C99A]">
          Seguimiento de Calidad del Servicio Cívico
        </p>
        <h2 className="text-xl font-bold text-[#22262D] dark:text-[#F4F8F4]">
          Evaluación de Experiencia Ciudadana y Calidad del Servicio
        </h2>
        <p className="text-sm text-[#465260] dark:text-[#B8C2D0] max-w-3xl leading-relaxed">
          Registra observaciones reales de ciudadanos ejecutando las cinco consultas clave de la plataforma para medir claridad informativa, tiempos de consulta y oportunidades de mejora operativa en Popayán.
        </p>
      </div>

      {/* Resumen cuantitativo */}
      {token && <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Evaluaciones registradas
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#22262D] dark:text-[#EEF2EF] mt-1">
            {summary.total}
          </p>
        </div>
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Tiempo promedio (seg)
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1F6B36] dark:text-[#66B853] mt-1">
            {summary.avgDurationSeconds}s
          </p>
        </div>
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Facilidad percibida promedio (1–5)
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B46B10] dark:text-[#E9A655] mt-1">
            {summary.avgEaseScore}
          </p>
        </div>
      </div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#DCE9DF] dark:border-[#343C48] pb-3">
            <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
              Registrar evaluación de ciudadano
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono tabular-nums text-[#465260] dark:text-[#B8C2D0] flex items-center gap-1">
                <Timer className="w-3.5 h-3.5" />
                {elapsedSeconds}s
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#EBF4EE] dark:bg-[#2B313C] text-[#1F6B36] dark:text-[#85D476] border border-[#CFE0D4] dark:border-[#3A4352] rounded-lg cursor-pointer"
              >
                {timerRunning ? (
                  <>
                    <Square className="w-3 h-3" /> Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" /> Cronometrar
                  </>
                )}
              </button>
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-lg bg-[#EBF4EE] dark:bg-[#1E3324] border border-[#BFD4C5] dark:border-[#396747] text-xs text-[#1F6B36] dark:text-[#85D476]">
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                Código del ciudadano / usuario
              </label>
              <input
                type="text"
                required
                value={participantCode}
                onChange={(e) => setParticipantCode(e.target.value)}
                placeholder="Ej. CIU-01"
                className="w-full px-3 py-2 text-xs bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                Barrio o comuna consultada
              </label>
              <input
                type="text"
                value={sectorTested}
                onChange={(e) => setSectorTested(e.target.value)}
                placeholder="Ej. Comuna 4 - Centro Histórico"
                className="w-full px-3 py-2 text-xs bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-[#22262D] dark:text-[#EEF2EF]">
              Tareas completadas con éxito:
            </p>
            {(
              [
                [task1, setTask1, '1. Encontrar su barrio o comuna mediante búsqueda o selección'],
                [task2, setTask2, '2. Consultar los días y franjas horarias de recolección'],
                [task3, setTask3, '3. Identificar la fuente oficial y fecha de actualización'],
                [task4, setTask4, '4. Interpretar el mapa georreferenciado de Popayán'],
                [
                  task5,
                  setTask5,
                  '5. Comprender cuando un sector requiere confirmación adicional',
                ],
              ] as Array<[boolean, (v: boolean) => void, string]>
            ).map(([checked, setter, label], idx) => (
              <label
                key={idx}
                className="flex items-center gap-2.5 text-xs text-[#32363F] dark:text-[#C5D0DD] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                Errores
              </label>
              <input
                type="number"
                min={0}
                value={errorsCount}
                onChange={(e) => setErrorsCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                Tiempo (seg)
              </label>
              <input
                type="number"
                min={1}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                Facilidad (1–5)
              </label>
              <select
                value={easeScore}
                onChange={(e) => setEaseScore(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
              >
                <option value={5}>5 - Muy fácil</option>
                <option value={4}>4 - Fácil</option>
                <option value={3}>3 - Aceptable</option>
                <option value={2}>2 - Difícil</option>
                <option value={1}>1 - Muy difícil</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
              Comentarios y observaciones del servicio
            </label>
            <textarea
              rows={2}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Anotaciones sobre facilidad de búsqueda, claridad de horarios o sugerencias..."
              className="w-full px-3 py-2 text-xs bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:hover:bg-[#57A845] dark:text-[#111A14] rounded-lg cursor-pointer transition-colors"
          >
            Guardar evaluación de servicio
          </button>
        </form>

        <div className="lg:col-span-6 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DCE9DF] dark:border-[#343C48] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
              Historial de evaluaciones registradas
            </h3>
            {token && <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-[#525E6B] dark:text-[#8F9CB1]">
                {evaluations.length} registros
              </span>
              <button type="button" onClick={loadEvaluations} className="text-xs font-semibold text-[#1F6B36] underline dark:text-[#85C99A]">
                Actualizar
              </button>
            </div>}
          </div>

          {historyRestricted ? (
            <div className="p-6 text-sm text-[#525E6B] dark:text-[#B8C2D0]">
              Las respuestas de los participantes y sus comentarios solo están disponibles para personal autenticado. Puedes registrar una evaluación sin iniciar sesión.
            </div>
          ) : loadError ? (
            <div className="p-5 space-y-2">
              <p className="text-sm text-red-700 dark:text-red-300">{loadError}</p>
              <button type="button" onClick={loadEvaluations} className="text-xs font-semibold underline">Reintentar</button>
            </div>
          ) : loading ? (
            <p className="p-6 text-xs text-[#525E6B] dark:text-[#8F9CB1]">
              Cargando historial de evaluaciones...
            </p>
          ) : evaluations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-[#659980] dark:text-[#85C99A] mx-auto" />
              <p className="text-sm font-medium text-[#22262D] dark:text-[#EEF2EF]">
                Aún no hay evaluaciones registradas
              </p>
              <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1] max-w-sm mx-auto">
                No se precargan datos ficticios. Utiliza el formulario adjunto para registrar mediciones reales de atención y experiencia ciudadana.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744] max-h-[480px] overflow-y-auto">
              {evaluations.map((ev) => {
                const completedCount = [
                  ev.task1FindSector,
                  ev.task2CheckSchedule,
                  ev.task3IdentifySource,
                  ev.task4InterpretMap,
                  ev.task5UnderstandMissingInfo,
                ].filter(Boolean).length;

                return (
                  <div key={ev.id} className="p-4 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                        Usuario {ev.participantCode}
                        {ev.sectorTested ? ` · ${ev.sectorTested}` : ''}
                      </span>
                      <span className="font-mono tabular-nums text-[#525E6B] dark:text-[#8F9CB1]">
                        {formatDateEs(ev.createdAt)}
                      </span>
                    </div>
                    <p className="text-[#465260] dark:text-[#B8C2D0] font-mono tabular-nums">
                      Tareas: {completedCount}/5 · Errores: {ev.errorsCount} · Tiempo:{' '}
                      {ev.durationSeconds}s · Facilidad: {ev.easeScore}/5
                    </p>
                    {ev.comments && (
                      <p className="text-[#525E6B] dark:text-[#8F9CB1]">
                        {ev.comments}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
