import { useMemo, useState } from 'react';
import horariosData from '../data/horarios.json';

type Registro = { nombre:string; tipo:string; dias:string; hora_inicio:string; hora_fin:string; fuente:string; url_fuente:string; estado:string; fecha_consulta:string; observacion:string };
const registros = (horariosData.registros as Registro[]);

export function ScheduleLookup() {
 const [query,setQuery] = useState('');
 const filtered = useMemo(()=>{
  const q=query.trim().toLocaleLowerCase('es');
  return q ? registros.filter(r=>r.nombre.toLocaleLowerCase('es').includes(q)) : [];
 },[query]);
 return <section className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 sm:p-7 space-y-4">
  <div className="text-center space-y-2"><p className="text-xs font-semibold tracking-wide text-[#47765A]">CONSULTA DIRECTA DE HORARIOS</p><h2 className="text-2xl sm:text-3xl font-bold">¿En dónde vives?</h2><p className="text-sm text-[#586574] dark:text-[#B8C2D0]">Busca tu barrio o vereda y consulta los días y la hora de recolección.</p></div>
  <div className="max-w-2xl mx-auto"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Escribe tu barrio o vereda..." aria-label="Buscar barrio o vereda" className="w-full rounded-lg border border-[#BFD2C4] bg-[#F8FBF8] dark:bg-[#1B2028] px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[#77A889]"/></div>
  {query.trim().length>0 && <div className="max-w-3xl mx-auto space-y-3" aria-live="polite">
   {filtered.length ? filtered.map((r,i)=><article key={`${r.nombre}-${r.dias}-${i}`} className="rounded-xl border border-[#CFE0D4] dark:border-[#3A4352] p-4 space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-lg">{r.nombre}</h3><span className="text-xs rounded-full bg-[#EAF4EC] text-[#1F6B36] px-2 py-1">{r.tipo}</span></div><div className="grid sm:grid-cols-2 gap-2 text-sm"><p><strong>Días:</strong> {r.dias}</p><p><strong>Hora de inicio:</strong> {r.hora_inicio}</p></div><p className="text-xs text-[#687583]">{r.observacion}</p><div className="text-xs flex flex-wrap gap-2"><a className="underline text-[#1F6B36]" href={r.url_fuente} target="_blank" rel="noreferrer">Consultar fuente: Urbaser</a><span>Consulta: {r.fecha_consulta}</span></div></article>) : <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-[#30291B] p-4 text-sm text-amber-900 dark:text-amber-100"><strong>No hay información verificada disponible para este sector.</strong><p className="mt-1">Si no hay horarios dispuestos para tu zona, no saques tu basura. Consulta con el prestador antes de disponer los residuos.</p></div>}
  </div>}
  <div className="text-center text-xs text-[#687583]">{registros.length} registros cargados · Fuente pública: <a className="underline" href="https://urbaser.co/popayan/servicios/" target="_blank" rel="noreferrer">Urbaser Popayán</a></div>
 </section>;
}
