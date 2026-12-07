import { useMemo, useState } from 'react';
import { Search, MapPin, Clock3, CalendarDays, ExternalLink, Info, Truck, Route, Building2 } from 'lucide-react';
import horariosData from '../data/horarios.json';
import { PopayanMap } from './PopayanMap.tsx';
import type { PublicSectorOverview } from '../types.ts';

type ScheduleRecord = {
  nombre: string;
  tipo: string;
  dias: string;
  hora_inicio: string;
  hora_fin?: string;
  fuente: string;
  url_fuente: string;
  estado: string;
  fecha_consulta: string;
  observacion?: string;
};

const records = horariosData.registros as ScheduleRecord[];

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}

function similarity(query: string, name: string): number {
  const q = normalize(query);
  const n = normalize(name);
  if (!q || !n) return 0;
  if (n === q) return 1;
  if (n.includes(q) || q.includes(n)) return 0.96;
  const qt = q.split(' ');
  const nt = n.split(' ');
  const tokenScores = qt.map((token) => {
    if (nt.some((t) => t === token || t.includes(token) || token.includes(t))) return 1;
    return Math.max(...nt.map((t) => 1 - levenshtein(token, t) / Math.max(token.length, t.length, 1)));
  });
  const tokenScore = tokenScores.reduce((a, b) => a + b, 0) / tokenScores.length;
  const wholeScore = 1 - levenshtein(q, n) / Math.max(q.length, n.length, 1);
  return Math.max(tokenScore * 0.88, wholeScore);
}

export function CitizenPortal() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ScheduleRecord | null>(null);

  const matches = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    return records
      .map((record) => ({ record, score: similarity(q, record.nombre) }))
      .filter((item) => item.score >= 0.48)
      .sort((a, b) => b.score - a.score || a.record.nombre.localeCompare(b.record.nombre, 'es'))
      .slice(0, 7);
  }, [query]);

  const exactMatch = matches.find(({ record }) => normalize(record.nombre) === normalize(query));
  const chosen = selected ?? exactMatch?.record;

  const emptySectors: PublicSectorOverview[] = [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#CFE0D4] bg-white dark:bg-[#222730] dark:border-[#343C48] px-5 py-9 sm:px-10 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-[#4B7E66] dark:text-[#85C99A]">Consulta directa de horarios</p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">¿En dónde vives?</h1>
        <p className="mt-2 text-sm text-[#596574] dark:text-[#B8C2D0]">Escribe tu barrio o vereda y consulta los días y la hora de recolección.</p>

        <div className="relative mx-auto mt-6 max-w-2xl text-left">
          <div className="flex items-center rounded-xl border border-[#BFD4C5] bg-[#F7FAF7] dark:bg-[#1B2028] dark:border-[#3A4352] focus-within:ring-2 focus-within:ring-[#1F6B36]">
            <Search className="ml-4 h-5 w-5 shrink-0 text-[#659980]" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setSelected(null); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && matches.length > 0) setSelected(matches[0].record);
              }}
              placeholder="Ej. La Esmeralda, Lame, Julumito..."
              aria-label="Buscar barrio o vereda"
              autoComplete="off"
              className="w-full rounded-xl bg-transparent px-3 py-4 text-base outline-none"
            />
            {query && <button onClick={() => { setQuery(''); setSelected(null); }} className="mr-3 rounded-lg px-3 py-1.5 text-sm text-[#1F6B36] hover:bg-[#E7F1E9]">Limpiar</button>}
          </div>

          {!chosen && query.trim().length >= 2 && (
            <div className="mt-2 overflow-hidden rounded-xl border border-[#D5E2D8] bg-white dark:bg-[#222730] dark:border-[#3A4352] shadow-lg">
              {matches.length ? (
                <>
                  <p className="px-4 py-2 text-xs text-[#647166] dark:text-[#B8C2D0]">
                    {exactMatch ? 'Coincidencia exacta' : '¿Quisiste decir alguno de estos sectores? Selecciona el correcto:'}
                  </p>
                  {matches.map(({ record, score }) => (
                    <button key={`${record.nombre}-${record.dias}-${record.hora_inicio}`} onClick={() => setSelected(record)}
                      className="flex w-full items-center justify-between gap-3 border-t border-[#E8EFE9] px-4 py-3 text-left hover:bg-[#F0F7F1] dark:border-[#343C48] dark:hover:bg-[#2B313C]">
                      <span>
                        <span className="block font-semibold">{record.nombre}</span>
                        <span className="text-xs text-[#69766D] dark:text-[#B8C2D0]">{record.tipo}</span>
                      </span>
                      <span className="text-xs text-[#4B7E66]">{score > 0.88 ? 'Coincidencia alta' : 'Parecido'}</span>
                    </button>
                  ))}
                </>
              ) : (
                <div className="px-4 py-4 text-sm text-[#596574] dark:text-[#B8C2D0]">
                  No encontramos coincidencias cercanas. Revisa la escritura o intenta con otro nombre.
                </div>
              )}
            </div>
          )}
        </div>

        {chosen && (
          <section className="mx-auto mt-5 max-w-3xl overflow-hidden rounded-2xl border border-[#BFD8C5] bg-white text-left shadow-sm dark:border-[#3A4352] dark:bg-[#1B2028]" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4ECE5] bg-[#F2F8F3] px-5 py-4 dark:border-[#343C48] dark:bg-[#222D27]">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#47765A] dark:text-[#85C99A]">Resultado de consulta</p>
                <h2 className="mt-1 text-xl font-bold text-[#202A23] dark:text-[#EEF2EF]">{chosen.nombre}</h2>
                <p className="mt-0.5 text-sm text-[#647166] dark:text-[#B8C2D0]">{chosen.tipo}</p>
              </div>
              <span className="rounded-full border border-[#C9DDCE] bg-white px-3 py-1.5 text-xs font-semibold text-[#27643A] dark:border-[#46634D] dark:bg-[#1B2028] dark:text-[#A8D8B2]">
                {chosen.estado || 'Registro publicado en fuente pública'}
              </span>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#DCE9DF] bg-[#FAFCFA] p-4 dark:border-[#343C48] dark:bg-[#222730]">
                <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
                  <CalendarDays className="h-5 w-5"/>
                  <p className="text-xs font-semibold uppercase tracking-wide">Días de recolección</p>
                </div>
                <p className="mt-2 text-base font-bold text-[#22262D] dark:text-[#EEF2EF]">{chosen.dias}</p>
              </div>
              <div className="rounded-xl border border-[#DCE9DF] bg-[#FAFCFA] p-4 dark:border-[#343C48] dark:bg-[#222730]">
                <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
                  <Clock3 className="h-5 w-5"/>
                  <p className="text-xs font-semibold uppercase tracking-wide">Hora de inicio</p>
                </div>
                <p className="mt-2 text-base font-bold text-[#22262D] dark:text-[#EEF2EF]">{chosen.hora_inicio || 'No especificada'}</p>
              </div>
              <div className="rounded-xl border border-[#DCE9DF] bg-[#FAFCFA] p-4 dark:border-[#343C48] dark:bg-[#222730] sm:col-span-2">
                <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
                  <Info className="h-5 w-5"/>
                  <p className="text-xs font-semibold uppercase tracking-wide">Hora de finalización</p>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                  {chosen.hora_fin && !/no especificada/i.test(chosen.hora_fin) ? chosen.hora_fin : 'No especificada por la fuente pública'}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-[#E4ECE5] px-5 py-4 text-sm dark:border-[#343C48]">
              {chosen.observacion && (
                <p className="flex items-start gap-2 text-[#586574] dark:text-[#B8C2D0]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0"/>
                  <span>{chosen.observacion}</span>
                </p>
              )}
              <div className="grid gap-2 text-xs text-[#586574] dark:text-[#B8C2D0] sm:grid-cols-2">
                <p><strong>Fuente:</strong> {chosen.fuente || 'No indicada'}</p>
                <p><strong>Fecha de consulta:</strong> {chosen.fecha_consulta || 'No registrada'}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a href={chosen.url_fuente} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1F6B36] underline dark:text-[#85C99A]">
                  Consultar fuente original <ExternalLink className="h-3.5 w-3.5"/>
                </a>
                <button type="button" onClick={() => setSelected(null)}
                  className="rounded-lg border border-[#BFD4C5] px-3 py-2 text-xs font-semibold text-[#1F6B36] hover:bg-[#F0F7F1] dark:border-[#3A4352] dark:text-[#85C99A] dark:hover:bg-[#2B313C]">
                  Cambiar búsqueda
                </button>
              </div>
            </div>
          </section>
        )}
        {!chosen && query.trim().length >= 2 && matches.length === 0 && (
          <div className="mx-auto mt-4 max-w-2xl rounded-lg bg-[#FFF7E8] p-4 text-left text-sm text-[#79520D]">
            <strong>No hay información verificada disponible para este sector.</strong>
            <p className="mt-1">Si no hay horarios dispuestos para tu zona, no saques tu basura.</p>
          </div>
        )}
        <p className="mt-5 text-sm font-semibold text-[#1F6B36] dark:text-[#85C99A]">No encuentras alguna ruta? LLámanos: Cel: <a href="tel:3104967219" className="underline underline-offset-2">3104967219</a></p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#CFE0D4] bg-white dark:bg-[#222730] dark:border-[#343C48]">
        <PopayanMap sectors={emptySectors} selectedSectorId={null} onSelectSector={() => undefined} userCoords={null}/>
        <div className="border-t border-[#DCE9DF] bg-[#F7FAF7] px-5 py-5 text-center dark:border-[#343C48] dark:bg-[#1E232B]">
          <div className="mx-auto flex max-w-2xl items-center justify-center gap-2 text-sm font-semibold text-[#1F6B36] dark:text-[#85C99A]">
            <MapPin className="h-4 w-4"/>
            Próximamente podrás seguir el recorrido de los carros recolectores en tiempo real.
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#CFE0D4] bg-white dark:bg-[#222730] dark:border-[#343C48]">
        <div className="grid gap-0 md:grid-cols-[0.9fr_1.1fr]">
          <div className="min-h-[230px] bg-[#EAF2EC] dark:bg-[#1B2028]">
            <img
              src="/assets/carro-recolector.webp"
              alt="Camión recolector de residuos realizando labores de recolección en Popayán"
              className="h-full min-h-[230px] w-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#397B50] dark:text-[#85C99A]">
              <Truck className="h-5 w-5"/>
              Servicio público de aseo
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#202A23] dark:text-[#EEF2EF]">
              Recolección de residuos en Popayán
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#596574] dark:text-[#B8C2D0]">
              Consulta los días y horarios publicados para tu barrio o vereda. Presenta tus residuos de acuerdo con el horario informado para tu sector.
            </p>
            <a href="https://urbaser.co/popayan/servicios/" target="_blank" rel="noreferrer"
              className="mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#1F6B36] underline dark:text-[#85C99A]">
              Ver información del prestador <ExternalLink className="h-4 w-4"/>
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#4B7E66] dark:text-[#85C99A]">Información adicional</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">Macrorrutas de recolección por comunas</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#647166] dark:text-[#B8C2D0]">
            Resumen de las coberturas y frecuencias que aparecen en la Tabla 5 del Programa para la Prestación del Servicio Público de Aseo de Urbaser Popayán, versión 2026 V1. Son datos de macrorrutas; para consultar el horario de una dirección concreta, utiliza el buscador por barrio o vereda.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-[#D7E4D9] bg-white p-5 shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
            <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
              <Route className="h-5 w-5"/>
              <span className="text-xs font-bold uppercase tracking-wide">Macrorruta 311</span>
            </div>
            <h3 className="mt-2 text-lg font-bold">Comunas 7 y 9</h3>
            <p className="mt-2 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Días:</strong> lunes, miércoles y viernes</p>
            <p className="mt-1 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Horario:</strong> 5:00 a. m. – 5:00 p. m.</p>
          </article>
          <article className="rounded-2xl border border-[#D7E4D9] bg-white p-5 shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
            <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
              <Route className="h-5 w-5"/>
              <span className="text-xs font-bold uppercase tracking-wide">Macrorruta 312</span>
            </div>
            <h3 className="mt-2 text-lg font-bold">Comunas 4, 5, 6 y 7</h3>
            <p className="mt-2 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Días:</strong> martes, jueves y sábado</p>
            <p className="mt-1 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Horario:</strong> 5:00 a. m. – 5:00 p. m.</p>
          </article>
          <article className="rounded-2xl border border-[#D7E4D9] bg-white p-5 shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
            <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
              <Route className="h-5 w-5"/>
              <span className="text-xs font-bold uppercase tracking-wide">Macrorruta 331</span>
            </div>
            <h3 className="mt-2 text-lg font-bold">Comunas 1, 3, 4 y 8</h3>
            <p className="mt-2 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Días:</strong> lunes, miércoles y viernes</p>
            <p className="mt-1 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Horario:</strong> 5:00 p. m. – 5:00 a. m. del día siguiente</p>
          </article>
          <article className="rounded-2xl border border-[#D7E4D9] bg-white p-5 shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
            <div className="flex items-center gap-2 text-[#397B50] dark:text-[#85C99A]">
              <Route className="h-5 w-5"/>
              <span className="text-xs font-bold uppercase tracking-wide">Macrorruta 332</span>
            </div>
            <h3 className="mt-2 text-lg font-bold">Comunas 1, 2 y 3</h3>
            <p className="mt-2 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Días:</strong> martes, jueves y sábado</p>
            <p className="mt-1 text-sm text-[#596574] dark:text-[#B8C2D0]"><strong>Horario:</strong> 5:00 p. m. – 5:00 a. m. del día siguiente</p>
          </article>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#D7E4D9] bg-white dark:border-[#343C48] dark:bg-[#222730]">
          <div className="border-b border-[#E4ECE5] px-5 py-4 dark:border-[#343C48]">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#397B50] dark:text-[#85C99A]"/>
              <h3 className="font-bold">Listado de comunas con macrorrutas documentadas</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-[#F2F8F3] text-[#315C3D] dark:bg-[#1B2028] dark:text-[#A8D8B2]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Comuna</th>
                  <th className="px-4 py-3 font-semibold">Macrorruta(s)</th>
                  <th className="px-4 py-3 font-semibold">Frecuencia documentada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE9] dark:divide-[#343C48]">
                <tr><td className="px-4 py-3 font-semibold">Comuna 1</td><td className="px-4 py-3">331 y 332</td><td className="px-4 py-3">Lun-Mié-Vie y Mar-Jue-Sáb (turno nocturno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 2</td><td className="px-4 py-3">332</td><td className="px-4 py-3">Mar-Jue-Sáb (turno nocturno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 3</td><td className="px-4 py-3">331 y 332</td><td className="px-4 py-3">Lun-Mié-Vie y Mar-Jue-Sáb (turno nocturno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 4</td><td className="px-4 py-3">312 y 331</td><td className="px-4 py-3">Mar-Jue-Sáb (diurno) y Lun-Mié-Vie (nocturno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 5</td><td className="px-4 py-3">312</td><td className="px-4 py-3">Mar-Jue-Sáb (diurno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 6</td><td className="px-4 py-3">312</td><td className="px-4 py-3">Mar-Jue-Sáb (diurno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 7</td><td className="px-4 py-3">311 y 312</td><td className="px-4 py-3">Lun-Mié-Vie y Mar-Jue-Sáb (diurno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 8</td><td className="px-4 py-3">331</td><td className="px-4 py-3">Lun-Mié-Vie (turno nocturno)</td></tr>
                <tr><td className="px-4 py-3 font-semibold">Comuna 9</td><td className="px-4 py-3">311</td><td className="px-4 py-3">Lun-Mié-Vie (diurno)</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5D8B8] bg-[#FFFAEF] px-4 py-3 text-xs leading-relaxed text-[#705522] dark:border-[#5A4B2E] dark:bg-[#2A261D] dark:text-[#E8D29D]">
          <strong>Importante:</strong> las macrorrutas agrupan áreas de cobertura y no reemplazan el horario específico publicado para cada barrio o vereda. En los recorridos nocturnos, la hora final corresponde a las 5:00 a. m. del día siguiente.
        </div>
        <p className="text-xs text-[#647166] dark:text-[#B8C2D0]">
          Fuente: <a className="font-semibold underline" href="https://urbaser.co/wp-content/uploads/2026/03/PPS-POPAYAN-2026.pdf" target="_blank" rel="noreferrer">Programa para la Prestación del Servicio Público de Aseo de Urbaser Popayán, 2026 V1, Tabla 5</a>.
        </p>
      </section>
    </div>
  );
}
