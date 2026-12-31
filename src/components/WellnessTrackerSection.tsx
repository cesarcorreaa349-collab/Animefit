import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BellOff,
  Check,
  ExternalLink,
  Footprints,
  Info,
  Lock,
  Minus,
  Moon,
  MoreVertical,
  Plus,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { PedometerStatus } from '../hooks/useAutoPedometer';
import {
  DailyWellnessLog,
  DailyWellnessState,
  SleepQuality,
  UserProfile,
} from '../types/animefit';
import { Modal } from './Modal';
import { NotificationSettingsCard } from './NotificationSettingsCard';
import { evaluateSleepRirReadiness } from '../utils/trainingIntelligence';

export const MIN_STEP_GOAL = 3000;

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultWellnessState(
  raw?: DailyWellnessState
): DailyWellnessState {
  return {
    stepGoal:
      raw && Number.isFinite(raw.stepGoal) && raw.stepGoal >= MIN_STEP_GOAL
        ? Math.min(50000, Math.round(raw.stepGoal))
        : 8000,
    sleepGoal:
      raw && Number.isFinite(raw.sleepGoal) && raw.sleepGoal >= 4
        ? Math.min(14, Math.round(raw.sleepGoal * 10) / 10)
        : 8,
    logs: raw?.logs && typeof raw.logs === 'object' ? raw.logs : {},
  };
}

export function getTodayWellnessLog(
  user: UserProfile,
  dateKey = getLocalDateKey()
): DailyWellnessLog {
  const state = getDefaultWellnessState(user.wellness);
  const existing = state.logs[dateKey];
  if (existing) {
    return {
      date: dateKey,
      steps: Math.max(0, Math.round(Number(existing.steps) || 0)),
      stepGoal: Math.max(
        MIN_STEP_GOAL,
        Math.min(50000, Math.round(Number(existing.stepGoal) || state.stepGoal))
      ),
      sleepHours: Math.max(0, Math.min(24, Number(existing.sleepHours) || 0)),
      sleepGoal: Math.max(4, Math.min(14, Number(existing.sleepGoal) || state.sleepGoal)),
      sleepQuality: existing.sleepQuality,
      bedTime: existing.bedTime,
      wakeTime: existing.wakeTime,
      stepsXpAwarded: Boolean(existing.stepsXpAwarded),
      sleepXpAwarded: Boolean(existing.sleepXpAwarded),
    };
  }
  return {
    date: dateKey,
    steps: 0,
    stepGoal: state.stepGoal,
    sleepHours: 0,
    sleepGoal: state.sleepGoal,
  };
}

function pruneRecentLogs(
  logs: Record<string, DailyWellnessLog>
): Record<string, DailyWellnessLog> {
  const keys = Object.keys(logs).sort().slice(-30);
  const out: Record<string, DailyWellnessLog> = {};
  for (const k of keys) {
    out[k] = logs[k];
  }
  return out;
}

function calculateSleepHoursBetween(bedTime: string, wakeTime: string): number | null {
  const bMatch = /^(\d{2}):(\d{2})$/.exec(bedTime.trim());
  const wMatch = /^(\d{2}):(\d{2})$/.exec(wakeTime.trim());
  if (!bMatch || !wMatch) return null;
  const bMin = Number(bMatch[1]) * 60 + Number(bMatch[2]);
  const wMin = Number(wMatch[1]) * 60 + Number(wMatch[2]);
  let diff = wMin - bMin;
  if (diff <= 0) diff += 24 * 60;
  const hours = Math.round((diff / 60) * 10) / 10;
  return Math.max(0, Math.min(24, hours));
}

const QUALITY_OPTIONS: Array<{
  id: SleepQuality;
  label: string;
}> = [
  { id: 'mala', label: 'Mala' },
  { id: 'regular', label: 'Regular' },
  { id: 'buena', label: 'Buena' },
  { id: 'excelente', label: 'Excelente' },
];

export function applyDetectedStepsToWellness(
  user: UserProfile,
  deltaSteps: number
): { nextWellness: DailyWellnessState; bonusXp: number; toastMsg?: string } {
  const todayKey = getLocalDateKey();
  const baseState = getDefaultWellnessState(user.wellness);
  const baseLog = getTodayWellnessLog(user, todayKey);
  const stepGoal = Math.max(
    MIN_STEP_GOAL,
    Math.min(50000, Math.round(baseState.stepGoal))
  );
  const nextSteps = Math.max(
    0,
    Math.min(60000, baseLog.steps + Math.max(0, Math.round(deltaSteps)))
  );

  const updatedLog: DailyWellnessLog = {
    ...baseLog,
    date: todayKey,
    steps: nextSteps,
    stepGoal,
  };

  let bonusXp = 0;
  let toastMsg: string | undefined;

  if (!updatedLog.stepsXpAwarded && updatedLog.steps >= stepGoal) {
    updatedLog.stepsXpAwarded = true;
    bonusXp = 20;
    toastMsg = '👟 ¡Meta diaria de pasos cumplida! +20 XP';
  }

  return {
    nextWellness: {
      stepGoal,
      sleepGoal: baseState.sleepGoal,
      logs: pruneRecentLogs({
        ...baseState.logs,
        [todayKey]: updatedLog,
      }),
    },
    bonusXp,
    toastMsg,
  };
}

export function buildSleepHoursUpdate(
  user: UserProfile,
  nextHours: number
): { nextWellness: DailyWellnessState; bonusXp: number; toastMsg?: string } {
  const todayKey = getLocalDateKey();
  const baseState = getDefaultWellnessState(user.wellness);
  const baseLog = getTodayWellnessLog(user, todayKey);
  const cleanHours = Math.max(
    0,
    Math.min(24, Math.round(nextHours * 10) / 10)
  );
  const stepGoal = Math.max(
    MIN_STEP_GOAL,
    Math.min(50000, Math.round(baseState.stepGoal))
  );
  const sleepGoal = Math.max(
    4,
    Math.min(14, Math.round(baseState.sleepGoal * 10) / 10)
  );

  const updatedLog: DailyWellnessLog = {
    ...baseLog,
    date: todayKey,
    stepGoal,
    sleepGoal,
    sleepHours: cleanHours,
  };

  let bonusXp = 0;
  let toastMsg: string | undefined;
  const sleepTargetForXp = Math.min(sleepGoal, 7);
  if (!updatedLog.sleepXpAwarded && updatedLog.sleepHours >= sleepTargetForXp) {
    updatedLog.sleepXpAwarded = true;
    bonusXp = 20;
    toastMsg = '🌙 ¡Buen descanso registrado! +20 XP';
  }

  return {
    nextWellness: {
      stepGoal,
      sleepGoal,
      logs: pruneRecentLogs({
        ...baseState.logs,
        [todayKey]: updatedLog,
      }),
    },
    bonusXp,
    toastMsg,
  };
}

interface WellnessTrackerSectionProps {
  user: UserProfile;
  pedometerStatus: PedometerStatus;
  hasMotionEvents: boolean;
  keepAliveEnabled: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  onToggleKeepAlive: () => void;
  onRequestPedometerPermission: () => void;
  reminderSupported: boolean;
  reminderPermission: NotificationPermission | 'unsupported';
  reminderEnabled: boolean;
  hoursSinceActivity: number | null;
  onRequestReminderPermission: () => void | Promise<unknown>;
  onRefreshReminderPermission: () => void;
  onToggleReminder: () => void;
  onTestReminder: () => void;
  onUpdateWellness: (
    nextWellness: DailyWellnessState,
    bonusXp?: number,
    toastMsg?: string
  ) => void;
  onToast: (msg: string) => void;
}

export function WellnessTrackerSection({
  user,
  pedometerStatus,
  hasMotionEvents,
  keepAliveEnabled,
  wakeLockActive,
  wakeLockSupported,
  onToggleKeepAlive,
  onRequestPedometerPermission,
  reminderSupported,
  reminderPermission,
  reminderEnabled,
  hoursSinceActivity,
  onRequestReminderPermission,
  onRefreshReminderPermission,
  onToggleReminder,
  onTestReminder,
  onUpdateWellness,
  onToast,
}: WellnessTrackerSectionProps) {
  const todayKey = getLocalDateKey();
  const state = getDefaultWellnessState(user.wellness);
  const todayLog = getTodayWellnessLog(user, todayKey);

  const latestLogRef = useRef(todayLog);
  const latestStateRef = useRef(state);
  latestLogRef.current = todayLog;
  latestStateRef.current = state;

  // Modals & manual fallback state
  const [stepGoalModalOpen, setStepGoalModalOpen] = useState(false);
  const [stepMenuOpen, setStepMenuOpen] = useState(false);
  const stepMenuRef = useRef<HTMLDivElement | null>(null);
  const [stepGoalInput, setStepGoalInput] = useState('');
  const [manualStepsOpen, setManualStepsOpen] = useState(false);
  const [manualStepsInput, setManualStepsInput] = useState('');

  const [sleepModalOpen, setSleepModalOpen] = useState(false);
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [sleepGoalModalOpen, setSleepGoalModalOpen] = useState(false);
  const [sleepGoalModalInput, setSleepGoalModalInput] = useState('');
  const sleepMenuRef = useRef<HTMLDivElement | null>(null);
  const [sleepHoursInput, setSleepHoursInput] = useState('');
  const [sleepGoalInput, setSleepGoalInput] = useState('');
  const [bedTimeInput, setBedTimeInput] = useState('23:00');
  const [wakeTimeInput, setWakeTimeInput] = useState('07:00');
  const [sleepQualityInput, setSleepQualityInput] =
    useState<SleepQuality>('buena');

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [pedometerInfoOpen, setPedometerInfoOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);

  useEffect(() => {
    if (!sleepMenuOpen && !stepMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (sleepMenuRef.current && !sleepMenuRef.current.contains(e.target as Node)) {
        setSleepMenuOpen(false);
      }
      if (stepMenuRef.current && !stepMenuRef.current.contains(e.target as Node)) {
        setStepMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSleepMenuOpen(false);
        setStepMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sleepMenuOpen, stepMenuOpen]);

  const sleepRirReadiness = useMemo(
    () => evaluateSleepRirReadiness(user),
    [user]
  );

  const modalSleepRirPreview = useMemo(
    () =>
      evaluateSleepRirReadiness(user, {
        sleepHours: Number(sleepHoursInput) || 0,
        sleepGoal: Number(sleepGoalInput) || state.sleepGoal,
        sleepQuality: sleepQualityInput,
      }),
    [user, sleepHoursInput, sleepGoalInput, sleepQualityInput, state.sleepGoal]
  );

  const commitTodayUpdate = (
    patch: Partial<DailyWellnessLog>,
    nextStepGoal?: number,
    nextSleepGoal?: number
  ) => {
    const baseState = latestStateRef.current;
    const baseLog = latestLogRef.current;
    const stepGoal = Math.max(
      MIN_STEP_GOAL,
      Math.min(50000, Math.round(nextStepGoal ?? baseState.stepGoal))
    );
    const sleepGoal = Math.max(
      4,
      Math.min(14, Math.round((nextSleepGoal ?? baseState.sleepGoal) * 10) / 10)
    );

    const updatedLog: DailyWellnessLog = {
      ...baseLog,
      ...patch,
      date: todayKey,
      stepGoal,
      sleepGoal,
    };

    let bonusXp = 0;
    const toastParts: string[] = [];

    if (!updatedLog.stepsXpAwarded && updatedLog.steps >= stepGoal) {
      updatedLog.stepsXpAwarded = true;
      bonusXp += 20;
      toastParts.push('👟 ¡Meta diaria de pasos cumplida! +20 XP');
    }

    const sleepTargetForXp = Math.min(sleepGoal, 7);
    if (!updatedLog.sleepXpAwarded && updatedLog.sleepHours >= sleepTargetForXp) {
      updatedLog.sleepXpAwarded = true;
      bonusXp += 20;
      toastParts.push('🌙 ¡Buen descanso registrado! +20 XP');
    }

    const nextState: DailyWellnessState = {
      stepGoal,
      sleepGoal,
      logs: pruneRecentLogs({
        ...baseState.logs,
        [todayKey]: updatedLog,
      }),
    };

    onUpdateWellness(
      nextState,
      bonusXp,
      toastParts.length > 0 ? toastParts.join(' · ') : undefined
    );
  };

  const adjustSleepHours = (delta: number) => {
    const nextHours = Math.max(
      0,
      Math.min(24, Math.round((todayLog.sleepHours + delta) * 10) / 10)
    );
    commitTodayUpdate({ sleepHours: nextHours });
  };

  const addManualSteps = (delta: number) => {
    const cleanDelta = Math.max(0, Math.min(30000, Math.round(delta)));
    if (cleanDelta <= 0) {
      onToast('Ingresa una cantidad válida de pasos mayor a 0.');
      return;
    }
    const nextSteps = Math.min(60000, todayLog.steps + cleanDelta);
    const added = nextSteps - todayLog.steps;
    if (added <= 0) {
      onToast('Ya alcanzaste el límite diario de 60.000 pasos.');
      return;
    }
    commitTodayUpdate({ steps: nextSteps });
    setManualStepsInput('');
    onToast(
      `👟 +${added.toLocaleString('es-ES')} pasos registrados (Hoy: ${nextSteps.toLocaleString('es-ES')})`
    );
  };

  const openStepGoalModal = () => {
    setStepGoalInput(String(state.stepGoal));
    setStepGoalModalOpen(true);
  };

  const saveStepGoalModal = () => {
    const parsedGoal = Math.max(
      MIN_STEP_GOAL,
      Math.min(50000, Math.round(Number(stepGoalInput) || state.stepGoal))
    );
    commitTodayUpdate({}, parsedGoal, undefined);
    setStepGoalModalOpen(false);
    onToast(`Meta diaria actualizada: ${parsedGoal.toLocaleString('es-ES')} pasos`);
  };

  const openSleepGoalModal = () => {
    setSleepMenuOpen(false);
    setSleepGoalModalInput(String(state.sleepGoal));
    setSleepGoalModalOpen(true);
  };

  const saveSleepGoalModal = () => {
    const parsedGoal = Math.max(
      4,
      Math.min(14, Math.round((Number(sleepGoalModalInput) || state.sleepGoal) * 10) / 10)
    );
    commitTodayUpdate({}, undefined, parsedGoal);
    setSleepGoalModalOpen(false);
    onToast(`Meta de sueño actualizada: ${parsedGoal} h`);
  };

  const openSleepModal = () => {
    setSleepHoursInput(
      todayLog.sleepHours > 0 ? String(todayLog.sleepHours) : '7.5'
    );
    setSleepGoalInput(String(state.sleepGoal));
    setBedTimeInput(todayLog.bedTime || '23:00');
    setWakeTimeInput(todayLog.wakeTime || '06:30');
    setSleepQualityInput(todayLog.sleepQuality || 'buena');
    setSleepModalOpen(true);
  };

  const handleTimeChange = (nextBed: string, nextWake: string) => {
    setBedTimeInput(nextBed);
    setWakeTimeInput(nextWake);
    const calc = calculateSleepHoursBetween(nextBed, nextWake);
    if (calc !== null) {
      setSleepHoursInput(String(calc));
    }
  };

  const saveSleepModal = () => {
    const parsedHours = Math.max(
      0,
      Math.min(24, Math.round((Number(sleepHoursInput) || 0) * 10) / 10)
    );
    const parsedGoal = Math.max(
      4,
      Math.min(14, Math.round((Number(sleepGoalInput) || state.sleepGoal) * 10) / 10)
    );
    commitTodayUpdate(
      {
        sleepHours: parsedHours,
        sleepQuality: sleepQualityInput,
        bedTime: bedTimeInput,
        wakeTime: wakeTimeInput,
      },
      undefined,
      parsedGoal
    );
    setSleepModalOpen(false);
    onToast(`Sueño guardado: ${parsedHours} h`);
  };

  // Ring math
  const radius = 28;
  const circumference = 2 * Math.PI * radius;

  const stepsPct = Math.min(100, Math.round((todayLog.steps / state.stepGoal) * 100));
  const stepsDashOffset = circumference * (1 - stepsPct / 100);
  const stepsDone = todayLog.steps >= state.stepGoal;
  const estKm = (todayLog.steps * 0.00075).toFixed(1);
  const estKcal = Math.round(todayLog.steps * 0.04);

  const sleepPct = Math.min(
    100,
    Math.round((todayLog.sleepHours / state.sleepGoal) * 100)
  );
  const sleepDashOffset = circumference * (1 - sleepPct / 100);
  const sleepStatus =
    todayLog.sleepHours === 0
      ? { label: 'Sin registro', color: 'text-[#8A92A2]' }
      : todayLog.sleepHours >= state.sleepGoal
      ? { label: 'Descanso óptimo', color: 'text-[#22C55E]' }
      : todayLog.sleepHours >= 6.5
      ? { label: 'Recuperación media', color: 'text-[#FACC15]' }
      : { label: 'Falta descanso', color: 'text-[#F59E0B]' };

  const last7Days = useMemo(() => {
    const out: Array<{
      dateKey: string;
      label: string;
      steps: number;
      stepGoal: number;
      sleepHours: number;
      sleepGoal: number;
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getLocalDateKey(d);
      const entry = state.logs[key];
      const dayLabel =
        i === 0
          ? 'Hoy'
          : d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
      out.push({
        dateKey: key,
        label: dayLabel,
        steps: entry?.steps || 0,
        stepGoal: entry?.stepGoal || state.stepGoal,
        sleepHours: entry?.sleepHours || 0,
        sleepGoal: entry?.sleepGoal || state.sleepGoal,
      });
    }
    return out;
  }, [state.logs, state.stepGoal, state.sleepGoal]);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-[#F8FAFC] flex items-center gap-2">
          <Footprints className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>ACTIVIDAD Y DESCANSO HOY</span>
        </h3>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setReminderModalOpen(true)}
            className={`${
              reminderEnabled ? 'af-gold-btn' : 'af-gold-btn'
            } min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap`}
          >
            {reminderEnabled ? (
              <Bell className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <BellOff className="w-3.5 h-3.5 text-[#FDE047]" />
            )}
            <span>Recordatorio 24h</span>
          </button>
          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="af-energy-btn min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#CBD5E1]" />
            <span>Historial 7 días</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Step Counter Card — Sky/Teal Reference */}
        <article className="af-steps-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#0F273B] border border-[#38BDF8]/55 flex items-center justify-center text-[#7DD3FC] shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.28)]">
                <Footprints className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-xs font-black uppercase tracking-wider text-[#F1F5F9] truncate">
                CONTADOR DE PASOS
              </h4>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full border ${
                  pedometerStatus === 'active'
                    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-400/45'
                    : pedometerStatus === 'needs_permission'
                    ? 'bg-amber-950/65 text-[#FDE68A] border-[#F59E0B]/55'
                    : pedometerStatus === 'denied' ||
                      pedometerStatus === 'iframe_blocked'
                    ? 'bg-amber-950/60 text-[#FCD34D] border-[#F59E0B]/45'
                    : 'bg-[#0C1522] text-[#CBD5E1] border-[#38BDF8]/30'
                }`}
              >
                {pedometerStatus === 'unsupported' ? (
                  <>
                    <Footprints className="w-3 h-3" />
                    Modo manual
                  </>
                ) : pedometerStatus === 'needs_permission' ? (
                  <>
                    <Lock className="w-3 h-3 text-[#FACC15]" />
                    Permiso pendiente
                  </>
                ) : pedometerStatus === 'iframe_blocked' ? (
                  <>
                    <Lock className="w-3 h-3" />
                    Vista previa
                  </>
                ) : pedometerStatus === 'denied' ? (
                  <>
                    <Lock className="w-3 h-3" />
                    Permiso denegado
                  </>
                ) : (
                  <>
                    <Activity className="w-3 h-3" />
                    Sensor activo
                  </>
                )}
              </span>

              <div ref={stepMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Opciones del contador de pasos"
                  aria-haspopup="menu"
                  aria-expanded={stepMenuOpen}
                  onClick={() => setStepMenuOpen((v) => !v)}
                  className="min-h-[30px] min-w-[30px] rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/[0.08] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                {stepMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-1.5 z-30 min-w-[205px] rounded-xl bg-[#10141E] border border-white/12 shadow-xl p-1 af-modal-enter"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setStepMenuOpen(false);
                        openStepGoalModal();
                      }}
                      className="w-full min-h-[38px] px-3 rounded-lg text-left text-xs font-semibold text-[#F1F5F9] hover:bg-white/[0.08] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                      <span>Cambiar meta de pasos</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setStepMenuOpen(false);
                        setManualStepsOpen((v) => !v);
                      }}
                      className="w-full min-h-[38px] px-3 rounded-lg text-left text-xs font-semibold text-[#F1F5F9] hover:bg-white/[0.08] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                      <span>
                        {manualStepsOpen ? 'Ocultar suma manual' : 'Sumar pasos manuales'}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setStepMenuOpen(false);
                        setHistoryModalOpen(true);
                      }}
                      className="w-full min-h-[38px] px-3 rounded-lg text-left text-xs font-semibold text-[#F1F5F9] hover:bg-white/[0.08] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      <span>Ver historial (7 días)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-[62px] h-[62px] shrink-0 flex items-center justify-center rounded-full shadow-[0_0_20px_rgba(56,189,248,0.28)]">
                <svg className="w-[62px] h-[62px] -rotate-90" viewBox="0 0 72 72">
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke="rgba(56,189,248,0.22)"
                    strokeWidth="5.5"
                  />
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke={stepsDone ? '#4ADE80' : '#38BDF8'}
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={stepsDashOffset}
                    style={{
                      filter: `drop-shadow(0 0 6px ${stepsDone ? '#4ADE80' : '#38BDF8'})`,
                    }}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-[10px] font-black text-[#BAE6FD] tabular-nums">
                  {stepsPct}%
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-1 flex-wrap tabular-nums leading-none">
                  <span className="text-2xl font-black text-[#FFFFFF]">
                    {todayLog.steps.toLocaleString('es-ES')}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] font-semibold">
                    / {state.stepGoal.toLocaleString('es-ES')} pasos
                  </span>
                </div>
                <div className="text-[10.5px] text-[#94A3B8] mt-1 tabular-nums">
                  {stepsPct}% · ~{estKm} km · ~{estKcal} kcal
                  {stepsDone ? (
                    <span className="text-[#4ADE80] font-bold"> · +20 XP</span>
                  ) : null}
                </div>
              </div>
            </div>

            {pedometerStatus === 'needs_permission' ? (
              <button
                type="button"
                onClick={onRequestPedometerPermission}
                className="af-fire-btn-sm min-h-[34px] px-2.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0"
              >
                <span>Activar sensor</span>
              </button>
            ) : pedometerStatus === 'denied' ? (
              <button
                type="button"
                onClick={onRequestPedometerPermission}
                className="af-fire-btn-sm min-h-[34px] px-2.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0"
              >
                <span>Reintentar</span>
              </button>
            ) : pedometerStatus === 'iframe_blocked' ? (
              <a
                href={typeof window !== 'undefined' ? window.location.href : '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="af-energy-btn min-h-[34px] px-2.5 rounded-xl text-[10.5px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3 h-3 text-[#7DD3FC]" />
                <span>Abrir</span>
              </a>
            ) : null}
          </div>

          {pedometerStatus === 'active' && (
            <div className="flex items-center gap-2">
              {wakeLockSupported && (
                <button
                  type="button"
                  data-active={keepAliveEnabled ? 'true' : 'false'}
                  onClick={onToggleKeepAlive}
                  className={`${
                    keepAliveEnabled ? 'af-gold-btn' : 'af-energy-btn'
                  } min-h-[32px] flex-1 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />
                  <span>
                    {keepAliveEnabled
                      ? 'Modo caminata: Encendido'
                      : 'Mantener activo'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPedometerInfoOpen(true)}
                aria-label="Información sobre conteo en segundo plano"
                className={`af-energy-btn min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  wakeLockSupported ? 'shrink-0' : 'flex-1'
                }`}
              >
                <Info className="w-3.5 h-3.5 text-[#FCA5A5]" />
                <span>¿Al cerrar?</span>
              </button>
            </div>
          )}

          {/* Quick Manual Step Logging Row */}
          {(pedometerStatus !== 'active' ||
            !hasMotionEvents ||
            manualStepsOpen) && (
            <div className="flex flex-col gap-1.5 pt-2 border-t border-[#38BDF8]/18">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-bold text-[#CBD5E1]">
                  Registro manual rápido
                </span>
                <span className="text-[#7DD3FC]/90 font-semibold tabular-nums">
                  {todayLog.steps >= state.stepGoal
                    ? 'Meta cumplida'
                    : `Faltan ${(state.stepGoal - todayLog.steps).toLocaleString('es-ES')}`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  {[500, 1000, 2500].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => addManualSteps(qty)}
                      className="af-sleep-chip min-h-[34px] px-2.5 rounded-xl text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    >
                      <span>+{qty}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                  <input
                    type="number"
                    min={50}
                    max={30000}
                    step={100}
                    inputMode="numeric"
                    aria-label="Cantidad de pasos manuales"
                    value={manualStepsInput}
                    onChange={(e) => setManualStepsInput(e.target.value)}
                    placeholder="Ej. 1000"
                    className="af-input flex-1 min-w-0 min-h-[34px] rounded-xl px-2.5 text-xs font-bold text-[#F1F5F9] placeholder:text-[#64748B] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => addManualSteps(Number(manualStepsInput) || 0)}
                    className="af-fire-btn-sm min-h-[34px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Sumar</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </article>

        {/* Sleep Meter Card — Indigo/Violet Reference */}
        <article className="af-sleep-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#231D46] border border-[#8B5CF6]/55 flex items-center justify-center text-[#C4B5FD] shrink-0 shadow-[0_0_12px_rgba(139,92,246,0.3)]">
                <Moon className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-xs font-black uppercase tracking-wider text-[#F1F5F9] truncate">
                MEDIDOR DE SUEÑO
              </h4>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`text-[10.5px] font-bold whitespace-nowrap ${sleepStatus.color}`}>
                {sleepStatus.label}
              </span>
              <div ref={sleepMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Opciones del medidor de sueño"
                  aria-haspopup="menu"
                  aria-expanded={sleepMenuOpen}
                  onClick={() => setSleepMenuOpen((v) => !v)}
                  className="min-h-[30px] min-w-[30px] rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/[0.08] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                {sleepMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-1.5 z-30 min-w-[190px] rounded-xl bg-[#10141E] border border-white/12 shadow-xl p-1 af-modal-enter"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={openSleepGoalModal}
                      className="w-full min-h-[38px] px-3 rounded-lg text-left text-xs font-semibold text-[#F1F5F9] hover:bg-white/[0.08] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
                      <span>Cambiar meta de sueño</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative w-[62px] h-[62px] shrink-0 flex items-center justify-center rounded-full shadow-[0_0_24px_rgba(139,92,246,0.38)]">
                <svg className="w-[62px] h-[62px] -rotate-90" viewBox="0 0 72 72">
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke="rgba(139,92,246,0.28)"
                    strokeWidth="5.5"
                  />
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke={
                      todayLog.sleepHours >= state.sleepGoal
                        ? '#4ADE80'
                        : todayLog.sleepHours >= 6.5
                        ? '#A78BFA'
                        : todayLog.sleepHours > 0
                        ? '#818CF8'
                        : 'rgba(139,92,246,0.45)'
                    }
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={sleepDashOffset}
                    style={{
                      filter: 'drop-shadow(0 0 6px #8B5CF6)',
                    }}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-base text-[#DDD6FE] drop-shadow-[0_0_8px_rgba(167,139,250,0.8)]">
                  🌙
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-1 tabular-nums leading-none">
                  <span className="text-2xl font-black text-[#FFFFFF]">
                    {todayLog.sleepHours}h
                  </span>
                  <span className="text-[11px] text-[#A5B4FC] font-semibold">
                    / {state.sleepGoal}h meta
                  </span>
                </div>
                <div className="text-[10.5px] text-[#94A3B8] mt-1 tabular-nums">
                  Recomendado: {sleepRirReadiness.recommendedRangeLabel}
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap">
                {[5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((presetH) => {
                  const isSelected = Math.abs(todayLog.sleepHours - presetH) < 0.05;
                  return (
                    <button
                      key={presetH}
                      type="button"
                      data-active={isSelected ? 'true' : 'false'}
                      aria-label={`Marcar ${presetH} horas de sueño hoy`}
                      onClick={() => commitTodayUpdate({ sleepHours: presetH })}
                      className="af-sleep-chip min-h-[30px] px-2 rounded-lg text-[10.5px] font-extrabold tabular-nums whitespace-nowrap shrink-0"
                    >
                      {presetH}h
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustSleepHours(-0.5)}
                  aria-label="Restar media hora de sueño"
                  className="af-sleep-chip min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-0.5 tabular-nums whitespace-nowrap shrink-0"
                >
                  <Minus className="w-3 h-3" />
                  <span>0.5h</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustSleepHours(0.5)}
                  aria-label="Sumar media hora de sueño"
                  className="af-sleep-chip min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-0.5 tabular-nums whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>0.5h</span>
                </button>
                <button
                  type="button"
                  onClick={openSleepModal}
                  className="af-fire-btn-sm min-h-[34px] flex-1 px-3 rounded-xl text-[11px] font-extrabold whitespace-nowrap"
                >
                  <span>Registrar sueño</span>
                </button>
              </div>
            </div>
          </div>

          {/* Semáforo Sueño / RIR strip */}
          <div className="rounded-xl bg-[#101428]/88 border border-[#6366F1]/32 px-3 py-2 flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: sleepRirReadiness.color,
                boxShadow: `0 0 10px ${sleepRirReadiness.color}`,
              }}
            />
            <div className="min-w-0 flex-1 leading-snug">
              <div className="text-[11px] font-extrabold text-[#F1F5F9] truncate">
                Semáforo Sueño / RIR: {sleepRirReadiness.badge}
              </div>
              <div className="text-[10px] text-[#A5B4FC] tabular-nums">
                RIR sugerido: {sleepRirReadiness.targetRirLabel}
                {todayLog.sleepXpAwarded ? (
                  <span className="text-[#4ADE80] font-bold"> · +20 XP</span>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* Step Goal Modal */}
      <Modal
        open={stepGoalModalOpen}
        title="Meta Diaria de Pasos"
        onClose={() => setStepGoalModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3.5">
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 text-xs text-[#94A3B8] leading-relaxed">
            Cuando el sensor de movimiento está activo, los pasos se cuentan automáticamente. Si el permiso está bloqueado o caminaste sin el teléfono encima, podés sumarlos con el registro manual rápido.
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Meta diaria de pasos (mínimo 3.000)
            </label>
            <input
              type="number"
              min={MIN_STEP_GOAL}
              max={50000}
              step={500}
              inputMode="numeric"
              value={stepGoalInput}
              onChange={(e) => setStepGoalInput(e.target.value)}
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[5000, 8000, 10000, 12000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setStepGoalInput(String(preset))}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-bold tabular-nums ${
                    Number(stepGoalInput) === preset
                      ? 'bg-[#E62129] border-[#E62129] text-[#F1F5F9]'
                      : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                  }`}
                >
                  {preset.toLocaleString('es-ES')}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={saveStepGoalModal}
            className="af-crimson-btn min-h-[44px] w-full rounded-xl text-[#F1F5F9] text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar meta diaria
          </button>
        </div>
      </Modal>

      {/* Sleep Goal Modal */}
      <Modal
        open={sleepGoalModalOpen}
        title="Meta Diaria de Sueño"
        onClose={() => setSleepGoalModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Meta diaria de sueño (entre 4 y 14 horas)
            </label>
            <input
              type="number"
              min={4}
              max={14}
              step={0.5}
              inputMode="decimal"
              value={sleepGoalModalInput}
              onChange={(e) => setSleepGoalModalInput(e.target.value)}
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#8B5CF6]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[6, 7, 7.5, 8, 8.5, 9].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSleepGoalModalInput(String(preset))}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                    Number(sleepGoalModalInput) === preset
                      ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                      : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                  }`}
                >
                  {preset}h
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={saveSleepGoalModal}
            className="af-crimson-btn min-h-[44px] w-full rounded-xl text-[#F1F5F9] text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar meta de sueño
          </button>
        </div>
      </Modal>

      {/* Register Sleep Modal */}
      <Modal
        open={sleepModalOpen}
        title="Registrar Sueño de Hoy"
        onClose={() => setSleepModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Hora de dormir
              </label>
              <input
                type="time"
                value={bedTimeInput}
                onChange={(e) => handleTimeChange(e.target.value, wakeTimeInput)}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Hora de despertar
              </label>
              <input
                type="time"
                value={wakeTimeInput}
                onChange={(e) => handleTimeChange(bedTimeInput, e.target.value)}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Horas dormidas
              </label>
              <input
                type="number"
                min={0}
                max={24}
                step={0.5}
                inputMode="decimal"
                value={sleepHoursInput}
                onChange={(e) => setSleepHoursInput(e.target.value)}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Meta diaria (h)
              </label>
              <input
                type="number"
                min={4}
                max={14}
                step={0.5}
                inputMode="decimal"
                value={sleepGoalInput}
                onChange={(e) => setSleepGoalInput(e.target.value)}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm font-bold text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Calidad del descanso
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {QUALITY_OPTIONS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSleepQualityInput(q.id)}
                  className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                    sleepQualityInput === q.id
                      ? 'bg-[#E62129] border-[#E62129] text-[#F1F5F9]'
                      : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: modalSleepRirPreview.color,
                    boxShadow: `0 0 8px ${modalSleepRirPreview.color}`,
                  }}
                />
                <span className="text-xs font-extrabold text-[#F1F5F9]">
                  {modalSleepRirPreview.badge}
                </span>
              </div>
              <span
                className="text-xs font-black tabular-nums"
                style={{ color: modalSleepRirPreview.color }}
              >
                RIR sugerido hoy: {modalSleepRirPreview.targetRirLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8] leading-snug">
              Recomendación general: <strong className="text-[#F1F5F9]">{modalSleepRirPreview.recommendedRangeLabel}</strong>. {modalSleepRirPreview.advice}
            </p>
          </div>

          <button
            type="button"
            onClick={saveSleepModal}
            className="af-crimson-btn min-h-[44px] w-full rounded-xl text-[#F1F5F9] text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Guardar registro de sueño
          </button>
        </div>
      </Modal>

      {/* Last 7 Days Modal */}
      <Modal
        open={historyModalOpen}
        title="Resumen de los últimos 7 días"
        onClose={() => setHistoryModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-2">
          {last7Days.map((day) => {
            const sPct = Math.min(
              100,
              Math.round((day.steps / day.stepGoal) * 100)
            );
            const slPct = Math.min(
              100,
              Math.round((day.sleepHours / day.sleepGoal) * 100)
            );
            return (
              <div
                key={day.dateKey}
                className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#F1F5F9] capitalize">{day.label}</span>
                  <span className="text-[#8A92A2] tabular-nums">
                    {day.steps.toLocaleString('es-ES')} pasos · {day.sleepHours}h sueño
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-1.5 rounded-full bg-[#101218] overflow-hidden">
                    <div
                      className="h-full bg-[#E62129] rounded-full"
                      style={{ width: `${sPct}%` }}
                    />
                  </div>
                  <div className="h-1.5 rounded-full bg-[#101218] overflow-hidden">
                    <div
                      className="h-full bg-[#FACC15] rounded-full"
                      style={{ width: `${slPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Pedometer Background & Save Behavior Modal */}
      <Modal
        open={pedometerInfoOpen}
        title="Conteo al Minimizar o Cerrar"
        onClose={() => setPedometerInfoOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3 text-xs text-[#8A92A2] leading-relaxed">
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3">
            <strong className="text-[#F1F5F9] block mb-1">
              Guardado automático sin perder pasos
            </strong>
            Cada paso detectado se guarda al instante en tu dispositivo y se sincroniza automáticamente cuando minimizás o cerrás la app.
          </div>
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3">
            <strong className="text-[#F1F5F9] block mb-1">
              Limitación del navegador al cerrar la app
            </strong>
            Por seguridad del sistema en Android e iOS, ningún navegador ni app web (PWA) puede leer el acelerómetro cuando cerrás la app por completo. Para seguir contando en una caminata, activá <strong className="text-[#FCA5A5]">Mantener activo al caminar</strong> y dejá la app abierta sin cerrarla.
          </div>
          <button
            type="button"
            onClick={() => setPedometerInfoOpen(false)}
            className="af-crimson-btn min-h-[42px] w-full rounded-xl text-[#F1F5F9] text-sm font-extrabold"
          >
            Entendido
          </button>
        </div>
      </Modal>

      {/* 24h Inactivity Reminder Modal */}
      <Modal
        open={reminderModalOpen}
        title="Notificaciones y Recordatorio (24h)"
        onClose={() => setReminderModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <NotificationSettingsCard
          variant="modal"
          supported={reminderSupported}
          permission={reminderPermission}
          enabled={reminderEnabled}
          hoursSinceActivity={hoursSinceActivity}
          onRequestPermission={onRequestReminderPermission}
          onRefreshPermission={onRefreshReminderPermission}
          onToggleReminder={onToggleReminder}
          onTestReminder={onTestReminder}
        />
      </Modal>
    </section>
  );
}
