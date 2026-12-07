import {
  AlertTriangle,
  Check,
  Database,
  FileSpreadsheet,
  History,
  Lock,
  LogOut,
  MapPin,
  Plus,
  Route as RouteIcon,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest, formatDateEs } from '../lib/api.ts';

interface AdminDashboardData {
  communes: Array<{ id: number; code: string; name: string; isDemo: boolean }>;
  sectors: Array<{
    id: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    isDemo: boolean;
    coverageStatus: string;
  }>;
  neighborhoods: Array<{
    id: number;
    name: string;
    communeId: number;
    communeName: string;
    sectorId: number | null;
    sectorName: string | null;
    isDemo: boolean;
  }>;
  geometries: Array<{
    id: number;
    sectorId: number;
    geometryType: string;
    centroidLat: number;
    centroidLng: number;
    sourceNote: string;
  }>;
  routes: Array<{
    id: number;
    code: string;
    name: string;
    wasteType: string;
    isActive: boolean;
    isDemo: boolean;
  }>;
  sources: Array<{
    id: number;
    entityName: string;
    documentTitle: string;
    referenceUrl: string | null;
    consultedAt: string;
    updatedAt: string;
    recordedByName: string;
    notes: string | null;
    isDemo: boolean;
  }>;
  schedules: Array<{
    id: number;
    sectorId: number;
    sectorName: string;
    routeId: number;
    routeName: string;
    wasteType: string;
    sourceId: number;
    sourceEntityName: string;
    daysDisplay: string;
    timeStart: string;
    timeEnd: string;
    recommendations: string;
    published: boolean;
    isDemo: boolean;
    updatedAt: string;
    verificationStatus: string | null;
    verifiedByName: string | null;
    verifiedAt: string | null;
    verificationObservations: string | null;
  }>;
  users: Array<{
    id: number;
    email: string;
    fullName: string;
    roleId: number;
    roleName: string;
    isActive: boolean;
  }>;
  roles: Array<{ id: number; name: string; description: string }>;
  auditLogs: Array<{
    id: number;
    userEmail: string;
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    createdAt: string;
  }>;
}

type AdminTab = 'horarios' | 'territorio' | 'fuentes' | 'csv' | 'auditoria';

const DAYS_OPTIONS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];

const INPUT_CLASS =
  'w-full px-3 py-2 text-xs bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6B36] dark:focus:ring-[#66B853]';

export function AdminPanel() {
  const {
    user,
    token,
    loading,
    authError,
    bootstrapStatus,
    signInWithGoogle,
    loginLocal,
    claimInitialAdmin,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('horarios');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Confirmación antes de acciones críticas
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Formularios de acceso / configuración inicial
  const [loginEmail, setLoginEmail] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimName, setClaimName] = useState('');
  const [claimPassword, setClaimPassword] = useState('');

  // Formulario nuevo horario
  const [schSectorId, setSchSectorId] = useState<number>(0);
  const [schRouteId, setSchRouteId] = useState<number>(0);
  const [schSourceId, setSchSourceId] = useState<number>(0);
  const [schDays, setSchDays] = useState<string[]>(['Lunes', 'Miércoles', 'Viernes']);
  const [schStart, setSchStart] = useState('05:00');
  const [schEnd, setSchEnd] = useState('17:00');
  const [schRecs, setSchRecs] = useState(
    'Presentar residuos cerrados sobre el andén sin obstruir la circulación, máximo 3 horas antes de la recolección.'
  );
  const [schIsDemo, setSchIsDemo] = useState(false);

  // Formularios territorio
  const [comCode, setComCode] = useState('');
  const [comName, setComName] = useState('');
  const [secCode, setSecCode] = useState('');
  const [secName, setSecName] = useState('');
  const [secCoverage, setSecCoverage] = useState<'completa' | 'parcial' | 'sin_cartografia'>('parcial');
  const [secIsDemo, setSecIsDemo] = useState(false);

  const [barrioName, setBarrioName] = useState('');
  const [barrioCommuneId, setBarrioCommuneId] = useState<number>(0);
  const [barrioSectorId, setBarrioSectorId] = useState<number>(0);

  // Geometría puntual rápida
  const [geoSectorId, setGeoSectorId] = useState<number>(0);
  const [geoLat, setGeoLat] = useState('2.4448');
  const [geoLng, setGeoLng] = useState('-76.6147');
  const [geoNote, setGeoNote] = useState('Coordenada referencial verificada por operación.');

  // Rutas y fuentes
  const [routeCode, setRouteCode] = useState('');
  const [routeName, setRouteName] = useState('');
  const [routeType, setRouteType] = useState<'ordinarios' | 'aprovechables' | 'organicos' | 'especial'>('ordinarios');
  const [srcEntity, setSrcEntity] = useState('');
  const [srcDoc, setSrcDoc] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcDate, setSrcDate] = useState('2026-12-03');
  const [srcNotes, setSrcNotes] = useState('');
  const [srcIsDemo, setSrcIsDemo] = useState(false);

  // CSV
  const [csvText, setCsvText] = useState(
    'communeCode,communeName,sectorCode,sectorName,neighborhoodName,routeCode,routeName,wasteType,days,timeStart,timeEnd,recommendations,sourceEntity,sourceDocument\nCOM-09,Comuna 9,SEC-COM-09,Comuna 9 — Lomas de Granada y La María,Lomas de Granada,MACRORUTA-90,Microruta Comuna 9,ordinarios,Martes|Jueves|Sábado,06:00,14:00,Presentar residuos cerrados sobre el andén.,URBASER POPAYÁN S.A. E.S.P.,Actualización operativa de microrutas'
  );
  const [csvResults, setCsvResults] = useState<
    Array<{ row: number; status: string; message: string }>
  >([]);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard', {
        token,
      });
      setData(res);
      if (res.sectors.length && !schSectorId) setSchSectorId(res.sectors[0].id);
      if (res.sectors.length && !geoSectorId) setGeoSectorId(res.sectors[0].id);
      if (res.sectors.length && !barrioSectorId) setBarrioSectorId(res.sectors[0].id);
      if (res.communes.length && !barrioCommuneId) setBarrioCommuneId(res.communes[0].id);
      if (res.routes.length && !schRouteId) setSchRouteId(res.routes[0].id);
      if (res.sources.length && !schSourceId) setSchSourceId(res.sources[0].id);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al cargar datos administrativos.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [token, schSectorId, geoSectorId, barrioSectorId, barrioCommuneId, schRouteId, schSourceId]);

  useEffect(() => {
    if (user && token) {
      loadDashboard();
    }
  }, [user, token, loadDashboard]);

  const handleLocalLogin = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await loginLocal(loginEmail, loginPassword);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No fue posible iniciar sesión.',
      });
    }
  };

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await claimInitialAdmin(claimEmail, claimName, claimPassword);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No fue posible configurar el acceso.',
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-10 text-center text-sm text-[#525E6B] dark:text-[#8F9CB1]">
        Verificando credenciales de administración...
      </div>
    );
  }

  // Pantalla de acceso si no hay sesión
  if (!user || !token) {
    const showFirstRunClaim =
      bootstrapStatus &&
      !bootstrapStatus.localAdminClaimed &&
      !bootstrapStatus.passcodeConfigured;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#DCE9DF] dark:border-[#343C48] pb-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F6B36] dark:text-[#66B853]">
              <Lock className="w-4 h-4" />
              Módulo Protegido de Administración
            </div>
            <h2 className="text-2xl font-bold text-[#22262D] dark:text-[#F4F8F4]">
              Gestión operativa, cartografía y verificación documental
            </h2>
            <p className="text-sm text-[#465260] dark:text-[#B8C2D0]">
              Inicia sesión con tu cuenta autorizada para administrar comunas, barrios, macrorutas, fuentes documentales y publicación de horarios de Popayán.
            </p>
          </div>

          {(authError || feedback) && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#341E22] border border-[#FECACA] dark:border-[#7F2D35] text-xs text-[#991B1B] dark:text-[#FCA5A5]">
              {feedback?.text || authError}
            </div>
          )}

          <form onSubmit={handleLocalLogin} className="mx-auto max-w-md space-y-4 rounded-xl border border-[#CFE0D4] dark:border-[#343C48] bg-[#F7FAF7] dark:bg-[#1B2028] p-5">
            <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">Acceso administrativo</h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium">Usuario</span>
              <input type="text" required autoComplete="username" value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)} placeholder="Usuario"
                className={INPUT_CLASS}/>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium">Contraseña</span>
              <input type="password" required autoComplete="current-password" value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)} placeholder="Contraseña"
                className={INPUT_CLASS}/>
            </label>
            <button type="submit" className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1F6B36] hover:bg-[#18542A] rounded-lg">
              Iniciar sesión
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (user && token) {
    return (
      <section className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-[#CFE0D4] bg-white p-6 shadow-sm dark:border-[#343C48] dark:bg-[#222730]">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#EAF4EC] p-3 text-[#1F6B36] dark:bg-[#263B2C] dark:text-[#A8D8B2]">
            <ShieldCheck className="h-6 w-6"/>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1F6B36] dark:text-[#85C99A]">Sesión administrativa iniciada</p>
            <h2 className="text-xl font-bold">Bienvenido, {user.fullName}</h2>
            <p className="text-sm text-[#647166] dark:text-[#B8C2D0]">Usuario: {user.email}</p>
          </div>
        </div>
        <div className="rounded-xl border border-[#DCE9DF] bg-[#F7FAF7] p-4 text-sm dark:border-[#343C48] dark:bg-[#1B2028]">
          <h3 className="font-semibold">Almacenamiento local persistente</h3>
          <p className="mt-1 text-[#647166] dark:text-[#B8C2D0]">
            Las evaluaciones ciudadanas se guardan en el archivo <code>data/evaluaciones_ciudadanas.json</code>, dentro de la carpeta de datos del proyecto en D:.
          </p>
        </div>
        <div className="rounded-xl border border-[#E9D7A9] bg-[#FFFAEF] p-4 text-sm text-[#705522] dark:border-[#5A4B2E] dark:bg-[#2A261D] dark:text-[#E8D29D]">
          <strong>Nota técnica:</strong> el acceso administrativo local ya funciona sin Google ni Firebase. Las funciones de edición de barrios, rutas y horarios del panel anterior todavía requieren la base de datos PostgreSQL configurada; no se simulan cambios ni se guardan datos administrativos en una base inexistente.
        </div>
        <button type="button" onClick={logout} className="rounded-lg bg-[#1F6B36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18542A]">
          Cerrar sesión
        </button>
      </section>
    );
  }

  const verifiedPublishedCount =
    data?.schedules.filter(
      (s) => s.published && s.verificationStatus === 'verificado'
    ).length ?? 0;
  const pendingCount =
    data?.schedules.filter((s) => s.verificationStatus !== 'verificado').length ?? 0;

  const canEdit = user.roleName === 'superadmin' || user.roleName === 'editor';
  const canVerify =
    user.roleName === 'superadmin' || user.roleName === 'verificador';

  const handleCreateSchedule = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/schedules', {
        method: 'POST',
        token,
        body: {
          sectorId: schSectorId,
          routeId: schRouteId,
          sourceId: schSourceId,
          daysOfWeek: schDays,
          timeStart: schStart,
          timeEnd: schEnd,
          recommendations: schRecs,
          published: false,
          isDemo: schIsDemo,
        },
      });
      setFeedback({
        type: 'success',
        text: 'Horario creado en estado "pendiente". Debe ser verificado antes de publicarse al ciudadano.',
      });
      await loadDashboard();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al crear horario.',
      });
    }
  };

  const handleVerifySchedule = async (
    scheduleId: number,
    status: 'verificado' | 'pendiente' | 'vencido' | 'rechazado',
    publish: boolean
  ) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/schedules/${scheduleId}/verification`, {
        method: 'PATCH',
        token,
        body: {
          status,
          publish,
          observations:
            status === 'verificado'
              ? 'Validado con fuente oficial registrada.'
              : `Estado actualizado a ${status}.`,
        },
      });
      setFeedback({
        type: 'success',
        text: `Horario #${scheduleId} actualizado a "${status}".`,
      });
      await loadDashboard();
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error al actualizar verificación.',
      });
    }
  };

  const handleDeleteSchedule = (scheduleId: number) => {
    setConfirmAction({
      title: `Eliminar horario #${scheduleId}`,
      message:
        'Esta acción eliminará el horario y su registro de verificación asociado. El evento quedará registrado en la auditoría.',
      onConfirm: async () => {
        await apiRequest(`/api/admin/schedules/${scheduleId}`, {
          method: 'DELETE',
          token,
        });
        setFeedback({ type: 'success', text: `Horario #${scheduleId} eliminado.` });
        await loadDashboard();
      },
    });
  };

  const handleToggleSectorStatus = (sector: AdminDashboardData['sectors'][number]) => {
    setConfirmAction({
      title: `${sector.isActive ? 'Desactivar' : 'Activar'} sector ${sector.code}`,
      message: sector.isActive
        ? 'Al desactivar este sector dejará de aparecer en el portal ciudadano.'
        : 'El sector volverá a estar visible para consulta ciudadana.',
      onConfirm: async () => {
        await apiRequest(`/api/admin/sectors/${sector.id}/status`, {
          method: 'PATCH',
          token,
          body: { isActive: !sector.isActive },
        });
        setFeedback({
          type: 'success',
          text: `Sector ${sector.code} ${!sector.isActive ? 'activado' : 'desactivado'}.`,
        });
        await loadDashboard();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Cabecera del panel administrativo */}
      <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Sesión administrativa · Rol:{' '}
            <strong className="text-[#1F6B36] dark:text-[#66B853]">{user.roleName}</strong> ·{' '}
            {user.email}
          </p>
          <h2 className="text-xl font-bold text-[#22262D] dark:text-[#F4F8F4] mt-0.5">
            Panel de Gestión, Verificación y Fuentes
          </h2>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#465260] dark:text-[#B8C2D0] bg-[#EBF4EE] dark:bg-[#2B313C] hover:bg-[#DCEADF] dark:hover:bg-[#353C4A] rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>

      {/* KPIs operativos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">Sectores registrados</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#22262D] dark:text-[#EEF2EF] mt-1">
            {data?.sectors.length ?? 0}
          </p>
        </div>
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Horarios publicados y verificados
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1F6B36] dark:text-[#66B853] mt-1">
            {verifiedPublishedCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
            Pendientes de confirmación
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B46B10] dark:text-[#E9A655] mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-4">
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">Fuentes documentadas</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#4B7E66] dark:text-[#85C99A] mt-1">
            {data?.sources.length ?? 0}
          </p>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="bg-[#FEF7E6] dark:bg-[#2F271A] border border-[#F2D28B] dark:border-[#634B24] rounded-xl px-5 py-3 text-xs text-[#7C4D0B] dark:text-[#F4C87A] flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#C97B18] dark:text-[#E9A655] shrink-0" />
          <span>
            Hay <strong>{pendingCount} horario(s)</strong> en estado pendiente de verificación documental. No se publicarán al ciudadano hasta contar con validación aprobada.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs border flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#EBF4EE] dark:bg-[#1E3324] border-[#BFD4C5] dark:border-[#396747] text-[#1F6B36] dark:text-[#85D476]'
              : 'bg-[#FEF2F2] dark:bg-[#341E22] border-[#FECACA] dark:border-[#7F2D35] text-[#991B1B] dark:text-[#FCA5A5]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-medium cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Navegación interna de pestañas */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E5EFE8] dark:bg-[#2B313C] rounded-xl w-fit">
        {(
          [
            ['horarios', 'Horarios y Verificación'],
            ['territorio', 'Sectores, Barrios y Mapa'],
            ['fuentes', 'Rutas y Fuentes'],
            ['csv', 'Importar CSV'],
            ['auditoria', 'Auditoría y Usuarios'],
          ] as Array<[AdminTab, string]>
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tabKey
                ? 'bg-white dark:bg-[#222730] text-[#22262D] dark:text-[#EEF2EF] shadow-sm'
                : 'text-[#465260] dark:text-[#B8C2D0] hover:text-[#22262D] dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loadingData && !data ? (
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-8 text-center text-sm text-[#525E6B] dark:text-[#8F9CB1]">
          Cargando registros operativos...
        </div>
      ) : null}

      {/* TAB 1: HORARIOS Y VERIFICACIÓN */}
      {data && activeTab === 'horarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {canEdit && (
            <form
              onSubmit={handleCreateSchedule}
              className="lg:col-span-4 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
                Registrar nuevo horario
              </h3>
              <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
                Todo horario nuevo requiere fuente oficial asociada e inicia en estado pendiente hasta su validación.
              </p>

              <div>
                <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                  Sector
                </label>
                <select
                  value={schSectorId}
                  onChange={(e) => setSchSectorId(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {data.sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                  Ruta de recolección
                </label>
                <select
                  value={schRouteId}
                  onChange={(e) => setSchRouteId(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {data.routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                  Fuente documental obligatoria
                </label>
                <select
                  value={schSourceId}
                  onChange={(e) => setSchSourceId(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  {data.sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.entityName} — {src.documentTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1.5">
                  Días de recolección
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OPTIONS.map((day) => {
                    const selected = schDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setSchDays((prev) =>
                            selected
                              ? prev.filter((d) => d !== day)
                              : [...prev, day]
                          )
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#1F6B36] dark:bg-[#66B853] text-white dark:text-[#111A14] border-[#1F6B36] dark:border-[#66B853]'
                            : 'bg-white dark:bg-[#1B2028] text-[#465260] dark:text-[#B8C2D0] border-[#BFD4C5] dark:border-[#3A4352]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                    Hora inicio
                  </label>
                  <input
                    type="time"
                    required
                    value={schStart}
                    onChange={(e) => setSchStart(e.target.value)}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                    Hora fin
                  </label>
                  <input
                    type="time"
                    required
                    value={schEnd}
                    onChange={(e) => setSchEnd(e.target.value)}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#465260] dark:text-[#B8C2D0] mb-1">
                  Recomendaciones ciudadanas
                </label>
                <textarea
                  rows={2}
                  required
                  value={schRecs}
                  onChange={(e) => setSchRecs(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#465260] dark:text-[#B8C2D0]">
                <input
                  type="checkbox"
                  checked={schIsDemo}
                  onChange={(e) => setSchIsDemo(e.target.checked)}
                />
                Etiquetar como registro de prueba (opcional)
              </label>

              <button
                type="submit"
                disabled={schDays.length === 0}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:hover:bg-[#57A845] dark:text-[#111A14] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                Guardar horario pendiente
              </button>
            </form>
          )}

          <div
            className={`${
              canEdit ? 'lg:col-span-8' : 'lg:col-span-12'
            } bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden`}
          >
            <div className="px-5 py-4 border-b border-[#DCE9DF] dark:border-[#343C48] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                Listado de horarios y estado de verificación
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#525E6B] dark:text-[#8F9CB1]">
                {data.schedules.length} registros
              </span>
            </div>

            <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744] max-h-[680px] overflow-y-auto">
              {data.schedules.map((sch) => (
                <div key={sch.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
                        #{sch.id} · {sch.routeName} ·{' '}
                        <span className="font-mono">
                          {sch.timeStart}–{sch.timeEnd}
                        </span>
                        {sch.isDemo && ' · DEMO / NO OFICIAL'}
                      </p>
                      <h4 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                        {sch.sectorName}
                      </h4>
                      <p className="text-xs text-[#465260] dark:text-[#B8C2D0] mt-0.5">
                        Días: <strong>{sch.daysDisplay}</strong> · Fuente:{' '}
                        {sch.sourceEntityName}
                      </p>
                    </div>

                    <div className="text-right text-xs">
                      <p
                        className={`font-semibold ${
                          sch.verificationStatus === 'verificado'
                            ? 'text-[#1F6B36] dark:text-[#66B853]'
                            : sch.verificationStatus === 'rechazado' ||
                                sch.verificationStatus === 'vencido'
                              ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                              : 'text-[#B46B10] dark:text-[#E9A655]'
                        }`}
                      >
                        Estado: {sch.verificationStatus || 'pendiente'}
                      </p>
                      <p className="text-[#525E6B] dark:text-[#8F9CB1]">
                        {sch.published ? 'Publicado al ciudadano' : 'No publicado'}
                      </p>
                      <p className="text-[#6B7888] dark:text-[#8F9CB1] font-mono tabular-nums">
                        Act: {formatDateEs(sch.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {canVerify && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleVerifySchedule(sch.id, 'verificado', true)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:hover:bg-[#57A845] dark:text-[#111A14] rounded-lg cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verificar y publicar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleVerifySchedule(sch.id, 'vencido', false)
                          }
                          className="px-3 py-1.5 text-xs font-medium text-[#7C4D0B] dark:text-[#F4C87A] bg-[#FEF7E6] dark:bg-[#3A2F1C] hover:bg-[#FDE8B8] dark:hover:bg-[#493A22] rounded-lg cursor-pointer"
                        >
                          Marcar vencido
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleVerifySchedule(sch.id, 'rechazado', false)
                          }
                          className="px-3 py-1.5 text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] bg-[#FEE2E2] dark:bg-[#3D2024] hover:bg-[#FECACA] dark:hover:bg-[#4E282E] rounded-lg cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSchedule(sch.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#7F2D35] hover:bg-[#FEF2F2] dark:hover:bg-[#341E22] rounded-lg cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SECTORES, BARRIOS Y GEOMETRÍAS */}
      {data && activeTab === 'territorio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            {canEdit && (
              <>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFeedback(null);
                    try {
                      await apiRequest('/api/admin/communes', {
                        method: 'POST',
                        token,
                        body: { code: comCode, name: comName, isDemo: false },
                      });
                      setComCode('');
                      setComName('');
                      setFeedback({ type: 'success', text: 'Comuna creada.' });
                      await loadDashboard();
                    } catch (err: unknown) {
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Error al crear comuna.',
                      });
                    }
                  }}
                  className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                    Nueva comuna
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={comCode}
                      onChange={(e) => setComCode(e.target.value)}
                      placeholder="Código (ej. COM-10)"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      required
                      value={comName}
                      onChange={(e) => setComName(e.target.value)}
                      placeholder="Nombre de comuna"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:text-[#111A14] rounded-lg cursor-pointer"
                  >
                    Crear comuna
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFeedback(null);
                    try {
                      await apiRequest('/api/admin/sectors', {
                        method: 'POST',
                        token,
                        body: {
                          code: secCode,
                          name: secName,
                          coverageStatus: secCoverage,
                          isDemo: secIsDemo,
                          isActive: true,
                        },
                      });
                      setSecCode('');
                      setSecName('');
                      setFeedback({ type: 'success', text: 'Sector registrado.' });
                      await loadDashboard();
                    } catch (err: unknown) {
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Error al crear sector.',
                      });
                    }
                  }}
                  className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                    Nuevo sector operativo
                  </h3>
                  <input
                    type="text"
                    required
                    value={secCode}
                    onChange={(e) => setSecCode(e.target.value)}
                    placeholder="Código único (ej. SEC-COM-10)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    required
                    value={secName}
                    onChange={(e) => setSecName(e.target.value)}
                    placeholder="Nombre del sector"
                    className={INPUT_CLASS}
                  />
                  <select
                    value={secCoverage}
                    onChange={(e) =>
                      setSecCoverage(
                        e.target.value as 'completa' | 'parcial' | 'sin_cartografia'
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="parcial">Cobertura cartográfica parcial</option>
                    <option value="completa">Cobertura cartográfica completa</option>
                    <option value="sin_cartografia">Sin cartografía</option>
                  </select>
                  <label className="flex items-center gap-2 text-xs text-[#465260] dark:text-[#B8C2D0]">
                    <input
                      type="checkbox"
                      checked={secIsDemo}
                      onChange={(e) => setSecIsDemo(e.target.checked)}
                    />
                    Etiquetar como registro de prueba (opcional)
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:text-[#111A14] rounded-lg cursor-pointer"
                  >
                    Guardar sector
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFeedback(null);
                    try {
                      await apiRequest('/api/admin/neighborhoods', {
                        method: 'POST',
                        token,
                        body: {
                          name: barrioName,
                          communeId: barrioCommuneId,
                          sectorId: barrioSectorId || null,
                          isDemo: false,
                        },
                      });
                      setBarrioName('');
                      setFeedback({ type: 'success', text: 'Barrio creado.' });
                      await loadDashboard();
                    } catch (err: unknown) {
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Error al crear barrio.',
                      });
                    }
                  }}
                  className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                    Asociar barrio a comuna y sector
                  </h3>
                  <input
                    type="text"
                    required
                    value={barrioName}
                    onChange={(e) => setBarrioName(e.target.value)}
                    placeholder="Nombre del barrio o vereda"
                    className={INPUT_CLASS}
                  />
                  <select
                    value={barrioCommuneId}
                    onChange={(e) => setBarrioCommuneId(Number(e.target.value))}
                    className={INPUT_CLASS}
                  >
                    {data.communes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={barrioSectorId}
                    onChange={(e) => setBarrioSectorId(Number(e.target.value))}
                    className={INPUT_CLASS}
                  >
                    {data.sectors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:text-[#111A14] rounded-lg cursor-pointer"
                  >
                    Agregar barrio
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setFeedback(null);
                    const lat = Number(geoLat);
                    const lng = Number(geoLng);
                    try {
                      await apiRequest('/api/admin/geometries', {
                        method: 'PUT',
                        token,
                        body: {
                          sectorId: geoSectorId,
                          geometryType: 'Point',
                          geojson: { type: 'Point', coordinates: [lng, lat] },
                          centroidLat: lat,
                          centroidLng: lng,
                          sourceNote: geoNote,
                          isDemo: false,
                        },
                      });
                      setFeedback({
                        type: 'success',
                        text: 'Coordenada geográfica actualizada.',
                      });
                      await loadDashboard();
                    } catch (err: unknown) {
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Coordenadas inválidas.',
                      });
                    }
                  }}
                  className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#B46B10] dark:text-[#E9A655]" />
                    Asignar punto georreferenciado
                  </h3>
                  <select
                    value={geoSectorId}
                    onChange={(e) => setGeoSectorId(Number(e.target.value))}
                    className={INPUT_CLASS}
                  >
                    {data.sectors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={geoLat}
                      onChange={(e) => setGeoLat(e.target.value)}
                      placeholder="Latitud (2.4448)"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                    <input
                      type="text"
                      value={geoLng}
                      onChange={(e) => setGeoLng(e.target.value)}
                      placeholder="Longitud (-76.6147)"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <input
                    type="text"
                    value={geoNote}
                    onChange={(e) => setGeoNote(e.target.value)}
                    placeholder="Nota cartográfica"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-[#111A14] bg-[#E9A655] hover:bg-[#D9933B] rounded-lg cursor-pointer"
                  >
                    Guardar geometría
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#DCE9DF] dark:border-[#343C48] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                  Sectores ({data.sectors.length})
                </h3>
              </div>
              <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744]">
                {data.sectors.map((s) => (
                  <div
                    key={s.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                        {s.name}
                      </p>
                      <p className="text-[#525E6B] dark:text-[#8F9CB1] font-mono">
                        {s.code} · Cobertura: {s.coverageStatus} ·{' '}
                        {s.isActive ? 'Activo' : 'Inactivo'}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleToggleSectorStatus(s)}
                        className="px-3 py-1.5 border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg hover:bg-[#EBF4EE] dark:hover:bg-[#2B313C] cursor-pointer"
                      >
                        {s.isActive ? 'Desactivar' : 'Activar'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#DCE9DF] dark:border-[#343C48]">
                <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                  Barrios y veredas registrados ({data.neighborhoods.length})
                </h3>
              </div>
              <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744] max-h-96 overflow-y-auto">
                {data.neighborhoods.map((n) => (
                  <div
                    key={n.id}
                    className="px-5 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#22262D] dark:text-[#EEF2EF]">
                        {n.name}
                      </p>
                      <p className="text-[#525E6B] dark:text-[#8F9CB1]">
                        {n.communeName} · {n.sectorName || 'Sin sector asignado'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RUTAS Y FUENTES */}
      {data && activeTab === 'fuentes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            {canEdit && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setFeedback(null);
                  try {
                    await apiRequest('/api/admin/routes', {
                      method: 'POST',
                      token,
                      body: {
                        code: routeCode,
                        name: routeName,
                        wasteType: routeType,
                        isDemo: false,
                      },
                    });
                    setRouteCode('');
                    setRouteName('');
                    setFeedback({ type: 'success', text: 'Ruta creada.' });
                    await loadDashboard();
                  } catch (err: unknown) {
                    setFeedback({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Error al crear ruta.',
                    });
                  }
                }}
                className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-1.5">
                  <RouteIcon className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
                  Nueva ruta de recolección
                </h3>
                <input
                  type="text"
                  required
                  value={routeCode}
                  onChange={(e) => setRouteCode(e.target.value)}
                  placeholder="Código de ruta (ej. MACRORUTA-91)"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  required
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  placeholder="Nombre descriptivo"
                  className={INPUT_CLASS}
                />
                <select
                  value={routeType}
                  onChange={(e) =>
                    setRouteType(
                      e.target.value as 'ordinarios' | 'aprovechables' | 'organicos' | 'especial'
                    )
                  }
                  className={INPUT_CLASS}
                >
                  <option value="ordinarios">Ordinarios</option>
                  <option value="aprovechables">Aprovechables</option>
                  <option value="organicos">Orgánicos / Césped</option>
                  <option value="especial">Especial / Plazas</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:text-[#111A14] rounded-lg cursor-pointer"
                >
                  Crear ruta
                </button>
              </form>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setFeedback(null);
                try {
                  await apiRequest('/api/admin/sources', {
                    method: 'POST',
                    token,
                    body: {
                      entityName: srcEntity,
                      documentTitle: srcDoc,
                      referenceUrl: srcUrl || null,
                      consultedAt: srcDate,
                      notes: srcNotes || null,
                      isDemo: srcIsDemo,
                    },
                  });
                  setSrcEntity('');
                  setSrcDoc('');
                  setSrcUrl('');
                  setSrcNotes('');
                  setFeedback({ type: 'success', text: 'Fuente registrada.' });
                  await loadDashboard();
                } catch (err: unknown) {
                  setFeedback({
                    type: 'error',
                    text: err instanceof Error ? err.message : 'Error al registrar fuente.',
                  });
                }
              }}
              className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#4B7E66] dark:text-[#85C99A]" />
                Registrar fuente de información
              </h3>
              <input
                type="text"
                required
                value={srcEntity}
                onChange={(e) => setSrcEntity(e.target.value)}
                placeholder="Entidad o fuente oficial responsable"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                required
                value={srcDoc}
                onChange={(e) => setSrcDoc(e.target.value)}
                placeholder="Título o referencia documental"
                className={INPUT_CLASS}
              />
              <input
                type="url"
                value={srcUrl}
                onChange={(e) => setSrcUrl(e.target.value)}
                placeholder="URL verificable (https://..., opcional)"
                className={INPUT_CLASS}
              />
              <div>
                <label className="block text-xs text-[#525E6B] dark:text-[#8F9CB1] mb-1">
                  Fecha de consulta
                </label>
                <input
                  type="date"
                  required
                  value={srcDate}
                  onChange={(e) => setSrcDate(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
              <textarea
                rows={2}
                value={srcNotes}
                onChange={(e) => setSrcNotes(e.target.value)}
                placeholder="Observaciones"
                className={INPUT_CLASS}
              />
              <label className="flex items-center gap-2 text-xs text-[#465260] dark:text-[#B8C2D0]">
                <input
                  type="checkbox"
                  checked={srcIsDemo}
                  onChange={(e) => setSrcIsDemo(e.target.checked)}
                />
                Etiquetar como fuente de prueba (opcional)
              </label>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-[#111A14] bg-[#E9A655] hover:bg-[#D9933B] rounded-lg cursor-pointer"
              >
                Guardar fuente
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE9DF] dark:border-[#343C48]">
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                Fuentes documentadas ({data.sources.length})
              </h3>
            </div>
            <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744]">
              {data.sources.map((src) => (
                <div key={src.id} className="p-4 text-xs space-y-1">
                  <p className="font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                    {src.entityName}
                  </p>
                  <p className="text-[#465260] dark:text-[#B8C2D0]">
                    {src.documentTitle}
                  </p>
                  <p className="text-[#525E6B] dark:text-[#8F9CB1] font-mono tabular-nums">
                    Consulta: {formatDateEs(src.consultedAt)} · Responsable: {src.recordedByName}
                  </p>
                  {src.notes && (
                    <p className="text-[#6B7888] dark:text-[#8F9CB1]">{src.notes}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: IMPORTACIÓN CSV */}
      {data && activeTab === 'csv' && (
        <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
              Importación masiva mediante CSV
            </h3>
            <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1]">
              Los horarios importados por CSV ingresan automáticamente en estado <strong>pendiente</strong> y sin publicar, exigiendo verificación documental posterior.
            </p>
          </div>

          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className={`${INPUT_CLASS} font-mono`}
          />

          <button
            type="button"
            disabled={!canEdit}
            onClick={async () => {
              setFeedback(null);
              try {
                const res = await apiRequest<{
                  results: Array<{ row: number; status: string; message: string }>;
                }>('/api/admin/import-csv', {
                  method: 'POST',
                  token,
                  body: { csvContent: csvText, markAsDemo: false },
                });
                setCsvResults(res.results);
                setFeedback({
                  type: 'success',
                  text: 'Proceso de importación CSV finalizado.',
                });
                await loadDashboard();
              } catch (err: unknown) {
                setFeedback({
                  type: 'error',
                  text: err instanceof Error ? err.message : 'Error al importar CSV.',
                });
              }
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1F6B36] hover:bg-[#18542A] dark:bg-[#66B853] dark:text-[#111A14] disabled:opacity-50 rounded-lg cursor-pointer"
          >
            Ejecutar importación CSV
          </button>

          {csvResults.length > 0 && (
            <div className="border border-[#DCE9DF] dark:border-[#343C48] rounded-lg divide-y divide-[#E7EFE9] dark:divide-[#303744] text-xs">
              {csvResults.map((r, i) => (
                <div key={i} className="px-4 py-2 flex items-center justify-between">
                  <span>
                    Fila {r.row}: {r.message}
                  </span>
                  <span
                    className={
                      r.status === 'imported'
                        ? 'text-[#1F6B36] dark:text-[#66B853] font-semibold'
                        : 'text-[#991B1B] dark:text-[#FCA5A5] font-semibold'
                    }
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDITORÍA Y USUARIOS */}
      {data && activeTab === 'auditoria' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE9DF] dark:border-[#343C48]">
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
                <History className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
                Historial de modificaciones (Auditoría)
              </h3>
            </div>
            <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744] max-h-[460px] overflow-y-auto">
              {data.auditLogs.length === 0 ? (
                <p className="p-5 text-xs text-[#525E6B] dark:text-[#8F9CB1]">
                  Aún no se registran eventos administrativos.
                </p>
              ) : (
                data.auditLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                        {log.action} · {log.entityType} #{log.entityId}
                      </span>
                      <span className="font-mono tabular-nums text-[#6B7888] dark:text-[#8F9CB1]">
                        {formatDateEs(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-[#465260] dark:text-[#B8C2D0]">{log.summary}</p>
                    <p className="text-[#6B7888] dark:text-[#8F9CB1]">
                      Responsable: {log.userEmail}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE9DF] dark:border-[#343C48]">
              <h3 className="text-sm font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
                <UserCog className="w-4 h-4 text-[#B46B10] dark:text-[#E9A655]" />
                Usuarios y roles
              </h3>
            </div>
            <div className="divide-y divide-[#E7EFE9] dark:divide-[#303744]">
              {data.users.map((u) => (
                <div key={u.id} className="p-4 text-xs flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                      {u.fullName}
                    </p>
                    <p className="text-[#525E6B] dark:text-[#8F9CB1]">{u.email}</p>
                  </div>
                  {user.roleName === 'superadmin' ? (
                    <select
                      value={u.roleId}
                      onChange={async (e) => {
                        const newRoleId = Number(e.target.value);
                        await apiRequest(`/api/admin/users/${u.id}/role`, {
                          method: 'PATCH',
                          token,
                          body: { roleId: newRoleId },
                        });
                        setFeedback({ type: 'success', text: 'Rol actualizado.' });
                        await loadDashboard();
                      }}
                      className="px-2.5 py-1.5 bg-[#F7FAF7] dark:bg-[#1B2028] text-[#22262D] dark:text-[#EEF2EF] border border-[#BFD4C5] dark:border-[#3A4352] rounded-lg"
                    >
                      {data.roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-medium text-[#1F6B36] dark:text-[#66B853]">
                      {u.roleName}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación crítica */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#C97B18] dark:text-[#E9A655] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-base font-semibold text-[#22262D] dark:text-[#EEF2EF]">
                  {confirmAction.title}
                </h4>
                <p className="text-xs text-[#465260] dark:text-[#B8C2D0] leading-relaxed">
                  {confirmAction.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-3.5 py-2 text-xs font-medium text-[#465260] dark:text-[#B8C2D0] bg-[#EBF4EE] dark:bg-[#2B313C] rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  try {
                    await fn();
                  } catch (err: unknown) {
                    setFeedback({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Operación fallida.',
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Confirmar acción
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
