import { Moon, Sun, ClipboardCheck, LockKeyhole, Home, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CitizenPortal } from './components/CitizenPortal.tsx';
import { UsabilityEvaluationView } from './components/UsabilityEvaluationView.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AuthProvider } from './context/AuthContext.tsx';

type Page = 'portal' | 'evaluation' | 'admin' | 'about';

function AboutPage() {
  return (
    <section className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[#CFE0D4] bg-white shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
      <div className="bg-[#1F6B36] px-6 py-8 text-center text-white sm:px-10">
        <img src="/assets/logo-unad-blanco.webp" alt="Universidad Nacional Abierta y a Distancia - UNAD" className="mx-auto mb-6 h-24 w-auto object-contain"/>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">Proyecto de grado · Diciembre de 2026</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-2xl font-bold leading-tight sm:text-3xl">
          Sistema web georreferenciado para consulta de horarios de recolección de residuos sólidos en Popayán, Cauca
        </h1>
      </div>
      <div className="space-y-7 px-6 py-8 text-center sm:px-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#647166] dark:text-[#B8C2D0]">Autor</p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F6B36] dark:text-[#85C99A]">Luis Homero López Obando</h2>
        </div>
        <div className="mx-auto h-px max-w-sm bg-[#DCE9DF] dark:bg-[#343C48]"/>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#647166] dark:text-[#B8C2D0]">Tutor</p>
          <p className="mt-2 text-base font-semibold">Daniel Andrés Guzmán Arévalo</p>
        </div>
        <div className="space-y-1">
          <p className="font-semibold">Programa de Ingeniería de Sistemas</p>
          <p className="text-sm text-[#647166] dark:text-[#B8C2D0]">Escuela de Ciencias Básicas Tecnología e Ingeniería</p>
          <p className="text-sm font-semibold">Universidad Nacional Abierta y a Distancia – UNAD</p>
        </div>
        <p className="text-sm text-[#647166] dark:text-[#B8C2D0]">Popayán, Cauca · Diciembre de 2026</p>
      </div>
    </section>
  );
}

function AppContent() {
  const [darkMode, setDarkMode] = useState(false);
  const [page, setPage] = useState<Page>('portal');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navItems: Array<{ id: Page; label: string; icon: typeof Home }> = [
    { id: 'portal', label: 'Portal Ciudadano', icon: Home },
    { id: 'evaluation', label: 'Evaluación Ciudadana', icon: ClipboardCheck },
    { id: 'admin', label: 'Administración', icon: LockKeyhole },
    { id: 'about', label: 'Nosotros', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8F4] dark:bg-[#181B21] text-[#22262D] dark:text-[#EEF2EF] transition-colors">
      <header className="sticky top-0 z-40 border-b border-[#CFE0D4] bg-white/95 backdrop-blur dark:border-[#343C48] dark:bg-[#222730]/95">
        <div className="mx-auto flex min-h-16 max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <button type="button" onClick={() => setPage('portal')} className="shrink-0" aria-label="Ir al portal ciudadano">
            <img src="/assets/aistudio/LOGO_RECOLECTA_SIN_FONDO_f5a082f1.png" alt="RECOLECTA POPAYÁN" className="h-8 w-auto"/>
          </button>
          <nav aria-label="Navegación principal" className="order-3 flex w-full items-center gap-1 overflow-x-auto sm:order-2 sm:w-auto">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setPage(id)}
                aria-current={page === id ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  page === id
                    ? 'bg-[#EAF4EC] text-[#1F6B36] dark:bg-[#263B2C] dark:text-[#A8D8B2]'
                    : 'text-[#465260] hover:bg-[#F1F6F2] dark:text-[#B8C2D0] dark:hover:bg-[#2B313C]'
                }`}>
                <Icon className="h-4 w-4"/>
                {label}
              </button>
            ))}
          </nav>
          <button type="button" onClick={() => setDarkMode((value) => !value)} aria-label="Cambiar tema"
            className="order-2 rounded-lg border border-[#CFE0D4] bg-[#F4F8F4] p-2 dark:border-[#3A4352] dark:bg-[#2B313C] sm:order-3">
            {darkMode ? <Sun className="h-4 w-4"/> : <Moon className="h-4 w-4"/>}
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {page === 'portal' && <CitizenPortal/>}
        {page === 'evaluation' && <UsabilityEvaluationView/>}
        {page === 'admin' && <AdminPanel/>}
        {page === 'about' && <AboutPage/>}
      </main>
      <footer className="border-t border-[#CFE0D4] bg-white px-4 py-4 text-center text-xs text-[#647166] dark:border-[#343C48] dark:bg-[#222730] dark:text-[#B8C2D0]">
        RECOLECTA POPAYÁN · Consulta pública de horarios de recolección
      </footer>
    </div>
  );
}

export default function App() {
  return <AuthProvider><AppContent/></AuthProvider>;
}
