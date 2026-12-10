import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  Flame,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Gift,
  Lightbulb,
  Link2,
  Minus,
  Moon,
  PackageOpen,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  Repeat,
  RotateCcw,
  StickyNote,
  Timer,
  Trash2,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BODEGA_CHEST_META } from '../data/bodegaCatalog';
import {
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import {
  ActiveWorkout,
  DailyWellnessState,
  ExerciseDef,
  ExerciseLocationType,
  ExerciseMuscle,
  Routine,
  RoutineFolder,
  UserProfile,
  WorkoutSummaryInfo,
} from '../types/animefit';
import {
  FURY_MODE_ATK_BONUS_PCT,
  beepRestDone,
  buildSmartRoutines,
  calculateEstimated1RM,
  computeDailyStreakSummary,
  formatDuration,
  formatFuryCountdown,
  getActiveCharacterStage,
  getAllExercisesForUser,
  getBestOneRmForExercise,
  getCharacterStage,
  getExerciseById,
  getFuryRemainingMs,
  getGlobalExerciseBaseline,
  getLastExerciseSetsHistory,
  getLevelInfo,
  getRecentExerciseSessionsHistory,
  reorderArrayItem,
  unlockRestAudio,
} from '../utils/animefit';
import { PedometerStatus } from '../hooks/useAutoPedometer';
import { CharacterAvatar } from './CharacterAvatar';
import { ChestRewardCard } from './ChestRewardCard';
import { DraggableExerciseStrip } from './DraggableExerciseStrip';
import { ExerciseSvg } from './ExerciseSvg';
import { Modal } from './Modal';
import { RoutineBuilderOverlay } from './RoutineBuilderOverlay';
import {
  buildSleepHoursUpdate,
  WellnessTrackerSection,
} from './WellnessTrackerSection';
import {
  BILBO_INCREMENT_PRESETS,
  type BilboState,
  computeBilboStartWeight,
  estimateBilbo1RM,
  getBilboCycleEntries,
  isPressBancaExercise,
  loadBilboState,
  logBilboExplosiveSet,
  saveBilboState,
  startNewBilboCycle,
  undoLastBilboEntry,
  updateBilboIncrement,
  updateBilboRm,
  updateBilboRoundingStep,
  validatePositiveBilboNumber,
} from '../utils/bilboMethod';
import { loadDailyMissionsState } from '../utils/dailyMissions';
import {
  BAR_WEIGHT_PRESETS_KG,
  calculatePlatesPerSide,
  isBarbellExercise,
} from '../utils/plateCalculator';
import {
  computeProgressiveOverloadSuggestion,
  computeRampUpSets,
  evaluateSleepRirReadiness,
  getLastRecordedWeightFromHistory,
  isMainCompoundRampUpExercise,
} from '../utils/trainingIntelligence';

interface TrainTabProps {
  user: UserProfile;
  activeWorkout: ActiveWorkout | null;
  onStartFreeWorkout: () => void;
  onStartRoutineWorkout: (routineId: string) => void;
  onUpdateActiveWorkout: (
    updater: (prev: ActiveWorkout) => ActiveWorkout,
    toastMsg?: string
  ) => void;
  onRecordPR: (exId: string, score: number) => void;
  onRecordOneRM: (params: {
    exId: string;
    exerciseName: string;
    newOneRm: number;
    prevOneRm: number;
    weight: number;
    reps: number;
    isAchievement: boolean;
  }) => void;
  onCancelActiveWorkout: () => void;
  onFinishActiveWorkout: (options?: {
    customDurationMs?: number;
  }) => WorkoutSummaryInfo | null;
  onSaveRoutine: (routine: Routine) => void;
  onDeleteRoutine: (routineId: string) => void;
  onTogglePublishRoutine: (routineId: string) => void;
  onSetStoryRoutine: (routineId: string) => void;
  onAddGeneratedRoutines: (routines: Routine[], folderId?: string) => void;
  onSaveFolder: (folder: RoutineFolder, selectedRoutineIds?: string[]) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveRoutineToFolder: (routineId: string, folderId: string | null) => void;
  onSaveCustomExercise: (ex: ExerciseDef) => void;
  onSaveExerciseNote?: (exId: string, note: string) => void;
  onUpdateWellness: (
    nextWellness: DailyWellnessState,
    bonusXp?: number,
    toastMsg?: string
  ) => void;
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
  onToast: (msg: string) => void;
  onNavigateToCharacter: () => void;
  onOpenBodega?: () => void;
}

const LOCATION_FILTERS: ('Todos' | ExerciseLocationType | 'Máquina Smith')[] = [
  'Todos',
  'Máquina Smith',
  'Máquinas Gym',
  'Pesos Libres',
  'Casa',
  'Calistenia',
];

const MUSCLE_FILTERS: ('Todos' | ExerciseMuscle)[] = [
  'Todos',
  'Pecho',
  'Espalda',
  'Piernas',
  'Glúteos',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Abdomen',
  'Cardio',
];

export function TrainTab({
  user,
  activeWorkout,
  onStartFreeWorkout,
  onStartRoutineWorkout,
  onUpdateActiveWorkout,
  onRecordPR,
  onRecordOneRM,
  onCancelActiveWorkout,
  onFinishActiveWorkout,
  onSaveRoutine,
  onDeleteRoutine,
  onTogglePublishRoutine,
  onSetStoryRoutine,
  onAddGeneratedRoutines,
  onSaveFolder,
  onDeleteFolder,
  onMoveRoutineToFolder,
  onSaveCustomExercise,
  onSaveExerciseNote,
  onUpdateWellness,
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
  onToast,
  onNavigateToCharacter,
  onOpenBodega,
}: TrainTabProps) {
  const [now, setNow] = useState(() => Date.now());
  const furyRemainingMs = getFuryRemainingMs(user, now);
  useEffect(() => {
    if (!user.furyMode?.expiresAt) return;
    if (user.furyMode.expiresAt <= Date.now()) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [user.furyMode?.expiresAt]);

  // Modals state
  const [selectorMode, setSelectorMode] = useState<
    null | 'active' | 'builder' | 'replace' | 'catalog'
  >(null);
  const [replaceTargetIdx, setReplaceTargetIdx] = useState<number | null>(null);
  const [exSearch, setExSearch] = useState('');
  const [exFilterType, setExFilterType] = useState<
    'Todos' | ExerciseLocationType | 'Máquina Smith'
  >('Todos');
  const [exFilterMuscle, setExFilterMuscle] = useState<
    'Todos' | ExerciseMuscle
  >('Todos');

  const [tutorialExId, setTutorialExId] = useState<string | null>(null);
  const [customExOpen, setCustomExOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custMuscle, setCustMuscle] = useState<ExerciseMuscle>('Pecho');
  const [custType, setCustType] =
    useState<ExerciseLocationType>('Máquinas Gym');
  const [custBw, setCustBw] = useState(false);
  const [custCardio, setCustCardio] = useState(false);
  const [custCues, setCustCues] = useState('');

  // Routine Builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderDraft, setBuilderDraft] = useState<Routine | null>(null);
  const [builderSelectedIdx, setBuilderSelectedIdx] = useState<number>(0);
  const [activeSelectedIdx, setActiveSelectedIdx] = useState<number>(0);

  // Smart Routine Generator state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiGoal, setAiGoal] = useState('hipertrofia');
  const [aiPlace, setAiPlace] = useState<'gym' | 'home' | 'calistenia'>('gym');
  const [aiDays, setAiDays] = useState(3);
  const [aiLevel, setAiLevel] = useState('intermedio');
  const [aiPublish, setAiPublish] = useState(false);

  // Summary modal state
  const [summaryInfo, setSummaryInfo] = useState<WorkoutSummaryInfo | null>(
    null
  );

  // Finish workout modal (editable duration + autofill pending sets)
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [finishMinutesInput, setFinishMinutesInput] = useState('0');
  const [finishSecondsInput, setFinishSecondsInput] = useState('0');

  // Confirm cancel workout modal
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmDeleteRoutineId, setConfirmDeleteRoutineId] = useState<
    string | null
  >(null);

  // Routine folders state
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [folderRoutineIds, setFolderRoutineIds] = useState<string[]>([]);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<
    string | null
  >(null);
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<
    Record<string, boolean>
  >({});
  const [moveRoutineId, setMoveRoutineId] = useState<string | null>(null);
  const [aiFolderId, setAiFolderId] = useState<string>('');

  const [restSoundEnabled, setRestSoundEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('animefit_rest_sound_v1') !== '0';
    } catch {
      return true;
    }
  });
  const [cleanWorkoutMode, setCleanWorkoutMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('animefit_clean_train_view_v1') !== '0';
    } catch {
      return true;
    }
  });
  const [openNoteExKeys, setOpenNoteExKeys] = useState<Record<string, boolean>>(
    {}
  );
  const [expandedRampUpKeys, setExpandedRampUpKeys] = useState<
    Record<string, boolean>
  >({});
  const [checkedRampUpSteps, setCheckedRampUpSteps] = useState<
    Record<string, boolean>
  >({});
  const [circuitNextHint, setCircuitNextHint] = useState<{
    fromIdx: number;
    targetIdx: number;
    targetName: string;
    nextSetNum: number;
  } | null>(null);
  const [confirmPausedDiscard, setConfirmPausedDiscard] = useState(false);

  // Bilbo Method state (Press Banca collapsible module)
  const [bilboState, setBilboState] = useState<BilboState>(() =>
    loadBilboState(user.username)
  );
  const [bilboOpenKeys, setBilboOpenKeys] = useState<Record<string, boolean>>({});
  const [bilboRmInput, setBilboRmInput] = useState<string>(() =>
    String(loadBilboState(user.username).rmKg)
  );
  const [bilboRepsInput, setBilboRepsInput] = useState<string>('');
  const [bilboCustomIncInput, setBilboCustomIncInput] = useState<string>('');
  const [bilboNewCycleRmInput, setBilboNewCycleRmInput] = useState<string>('');
  const [bilboError, setBilboError] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadBilboState(user.username);
    setBilboState(loaded);
    setBilboRmInput(String(loaded.rmKg));
    setBilboError(null);
  }, [user.username]);

  const commitBilboState = (next: BilboState) => {
    setBilboState(next);
    saveBilboState(user.username, next);
  };

  // Plate Calculator state (barbell exercises)
  const [plateCalcOpenKeys, setPlateCalcOpenKeys] = useState<
    Record<string, boolean>
  >({});
  const [plateCalcBarByKey, setPlateCalcBarByKey] = useState<
    Record<string, number>
  >({});
  const [plateCalcWeightByKey, setPlateCalcWeightByKey] = useState<
    Record<string, string>
  >({});

  const dailyMissionsSnapshot = useMemo(
    () => loadDailyMissionsState(user.username),
    [user.username, user.workoutsDone, user.roomBestFloor, user.secondaryCoins, summaryInfo]
  );

  const restSoundEnabledRef = useRef(restSoundEnabled);
  restSoundEnabledRef.current = restSoundEnabled;

  const restHeaderRef = useRef<HTMLDivElement | null>(null);
  const [isRestHeaderVisible, setIsRestHeaderVisible] = useState(true);
  const lastBeepedRestEndRef = useRef<number | null>(null);

  const toggleRestSound = () => {
    setRestSoundEnabled((prev) => {
      const next = !prev;
      if (next) unlockRestAudio();
      try {
        window.localStorage.setItem('animefit_rest_sound_v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const extendRestSeconds = (extraSec: number) => {
    if (restSoundEnabled) unlockRestAudio();
    lastBeepedRestEndRef.current = null;
    const clickNow = Date.now();
    setNow(clickNow);
    onUpdateActiveWorkout((prev) => {
      const baseEndAt =
        prev.restEndAt && prev.restEndAt > clickNow ? prev.restEndAt : clickNow;
      const nextEndAt = baseEndAt + extraSec * 1000;
      const remainingAfter = Math.max(1, Math.ceil((nextEndAt - clickNow) / 1000));
      return {
        ...prev,
        restDuration: Math.max(prev.restDuration || 90, remainingAfter),
        restEndAt: nextEndAt,
      };
    });
  };

  const toggleCleanWorkoutMode = () => {
    setCleanWorkoutMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('animefit_clean_train_view_v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Observe whether the top active timer card is visible in viewport
  useEffect(() => {
    if (!activeWorkout) {
      setIsRestHeaderVisible(true);
      return;
    }
    const el = restHeaderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsRestHeaderVisible(entry.isIntersecting);
      },
      {
        root: null,
        threshold: 0.05,
        rootMargin: '-56px 0px 0px 0px',
      }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeWorkout?.startedAt]);

  // Live timer tick for active workout + rest countdown
  useEffect(() => {
    if (!activeWorkout) {
      lastBeepedRestEndRef.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (
        activeWorkout.restEndAt &&
        activeWorkout.restEndAt <= current &&
        lastBeepedRestEndRef.current !== activeWorkout.restEndAt
      ) {
        lastBeepedRestEndRef.current = activeWorkout.restEndAt;
        onUpdateActiveWorkout((prev) => ({ ...prev, restEndAt: null }));
        onToast('⏰ ¡Descanso terminado! A por la siguiente serie.');
        if (restSoundEnabledRef.current) {
          beepRestDone();
        }
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [activeWorkout, onToast, onUpdateActiveWorkout]);

  const allExercises = useMemo(() => getAllExercisesForUser(user), [user]);
  const sleepReadiness = useMemo(() => evaluateSleepRirReadiness(user), [user]);

  const filteredExercises = useMemo(() => {
    const q = exSearch.toLowerCase().trim();
    return allExercises.filter((ex) => {
      const mSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.subTag.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q);
      const mType =
        exFilterType === 'Todos' ||
        (exFilterType === 'Máquina Smith'
          ? ex.subTag.toLowerCase().includes('smith') ||
            ex.name.toLowerCase().includes('smith')
          : ex.type === exFilterType);
      const mMuscle =
        exFilterMuscle === 'Todos' || ex.muscle === exFilterMuscle;
      return mSearch && mType && mMuscle;
    });
  }, [allExercises, exSearch, exFilterType, exFilterMuscle]);

  const openSelector = (
    mode: 'active' | 'builder' | 'replace' | 'catalog',
    replaceIdx?: number
  ) => {
    setExSearch('');
    setExFilterType('Todos');
    setExFilterMuscle('Todos');
    setReplaceTargetIdx(
      mode === 'replace' && typeof replaceIdx === 'number' ? replaceIdx : null
    );
    setSelectorMode(mode);
  };

  const openBuilder = (existing?: Routine, defaultFolderId?: string) => {
    setBuilderSelectedIdx(0);
    if (existing) {
      setBuilderDraft(JSON.parse(JSON.stringify(existing)));
    } else {
      setBuilderDraft({
        id: `r_${Date.now()}`,
        name: '',
        published: false,
        author: user.username,
        likes: 0,
        exercises: [],
        folderId: defaultFolderId || activeFolderId || undefined,
      });
    }
    setBuilderOpen(true);
  };

  const handlePickExercise = (ex: ExerciseDef) => {
    if (selectorMode === 'active' && activeWorkout) {
      const baseline = getGlobalExerciseBaseline(user, ex.id, {
        exName: ex.name,
        isCardio: ex.isCardio,
        isBodyweight: ex.isBodyweight,
      });
      const savedNote = user.exerciseNotes?.[ex.id] || '';
      onUpdateActiveWorkout(
        (prevW) => ({
          ...prevW,
          exercises: [
            ...prevW.exercises,
            {
              exId: ex.id,
              exName: ex.name,
              targetReps: '',
              notes: savedNote || undefined,
              baselinePr: baseline.bestPr,
              baselineHasPrior: baseline.hasPriorRecord,
              sets: [
                {
                  weight: '',
                  reps: '',
                  done: false,
                  isPR: false,
                },
              ],
            },
          ],
        }),
        'Ejercicio añadido'
      );
      setSelectorMode(null);
    } else if (selectorMode === 'builder' && builderDraft) {
      const nextIdx = builderDraft.exercises.length;
      setBuilderDraft({
        ...builderDraft,
        exercises: [
          ...builderDraft.exercises,
          {
            exId: ex.id,
            sets: 1,
            targetReps: '',
            plannedSets: [{ weight: '', reps: '' }],
          },
        ],
      });
      setBuilderSelectedIdx(nextIdx);
      setSelectorMode(null);
    } else if (
      selectorMode === 'replace' &&
      builderDraft &&
      replaceTargetIdx !== null
    ) {
      const nextExercises = builderDraft.exercises.map((item, idx) =>
        idx === replaceTargetIdx ? { ...item, exId: ex.id } : item
      );
      setBuilderDraft({
        ...builderDraft,
        exercises: nextExercises,
      });
      setReplaceTargetIdx(null);
      setSelectorMode(null);
    }
  };

  const handleSaveCustom = () => {
    const trimmed = custName.trim();
    if (!trimmed) {
      onToast('Escribe un nombre para el ejercicio.');
      return;
    }
    const newEx: ExerciseDef = {
      id: `cust_${Date.now()}`,
      name: trimmed,
      muscle: custMuscle,
      type: custType,
      subTag: 'Personalizado',
      isCardio: custCardio,
      isBodyweight: custBw,
      cues:
        custCues.trim() ||
        'Mantén una técnica limpia y rango de movimiento completo.',
    };
    onSaveCustomExercise(newEx);
    setCustomExOpen(false);
    setCustName('');
    setCustCues('');
    setCustBw(false);
    setCustCardio(false);
  };

  const tutorialEx = tutorialExId
    ? getExerciseById(tutorialExId, user)
    : undefined;

  const routines = user.routines || [];
  const folders = user.routineFolders || [];
  const folderIdsSet = new Set(folders.map((f) => f.id));
  const activeFolder = activeFolderId
    ? folders.find((f) => f.id === activeFolderId) || null
    : null;
  const visibleRoutines = activeFolder
    ? routines.filter((r) => r.folderId === activeFolder.id)
    : routines.filter((r) => !r.folderId || !folderIdsSet.has(r.folderId));

  const openCreateFolderModal = () => {
    setEditingFolderId(null);
    setFolderNameInput('');
    setFolderRoutineIds([]);
    setFolderModalOpen(true);
  };

  const openEditFolderModal = (folder: RoutineFolder) => {
    setEditingFolderId(folder.id);
    setFolderNameInput(folder.name);
    setFolderRoutineIds(
      routines.filter((r) => r.folderId === folder.id).map((r) => r.id)
    );
    setFolderModalOpen(true);
  };

  const toggleFolderRoutineSelection = (routineId: string) => {
    setFolderRoutineIds((prev) =>
      prev.includes(routineId)
        ? prev.filter((id) => id !== routineId)
        : [...prev, routineId]
    );
  };

  const handleSaveFolderModal = () => {
    const name = folderNameInput.trim();
    if (!name) {
      onToast('Escribe un nombre para la carpeta.');
      return;
    }
    const existing = editingFolderId
      ? folders.find((f) => f.id === editingFolderId)
      : null;
    const folder: RoutineFolder = {
      id: existing ? existing.id : `fld_${Date.now()}`,
      name,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    onSaveFolder(folder, folderRoutineIds);
    setFolderModalOpen(false);
    if (!existing) {
      setActiveFolderId(folder.id);
    }
  };

  const SUPERSET_GROUP_OPTIONS = ['', 'Sup. A', 'Sup. B', 'Circuito'] as const;
  const SUPERSET_GROUP_STYLES: Record<
    string,
    { label: string; border: string; badge: string }
  > = {
    'Sup. A': {
      label: '🔗 Sup. A',
      border: 'border-l-4 border-l-[#38BDF8]',
      badge: 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#38BDF8]',
    },
    'Sup. B': {
      label: '🔗 Sup. B',
      border: 'border-l-4 border-l-[#FACC15]',
      badge: 'bg-[#FACC15]/15 border-[#FACC15]/50 text-[#FACC15]',
    },
    Circuito: {
      label: '🔁 Circuito',
      border: 'border-l-4 border-l-[#A855F7]',
      badge: 'bg-[#A855F7]/15 border-[#A855F7]/50 text-[#D8B4FE]',
    },
  };

  // ACTIVE WORKOUT VIEW (shown only when workout is actively running, not pausedForLater)
  if (activeWorkout && !activeWorkout.pausedForLater) {
    const doneSets = activeWorkout.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.done).length,
      0
    );
    const totalSets = activeWorkout.exercises.reduce(
      (acc, ex) => acc + ex.sets.length,
      0
    );
    const isRestActive = Boolean(
      activeWorkout.restEndAt && activeWorkout.restEndAt > now
    );
    const restMsLeft = isRestActive && activeWorkout.restEndAt
      ? Math.max(0, activeWorkout.restEndAt - now)
      : 0;
    const restRemaining = isRestActive ? formatDuration(restMsLeft) : 'Listo';
    const restTotalMs = Math.max(1000, (activeWorkout.restDuration || 90) * 1000);
    const restPct = isRestActive
      ? Math.min(100, Math.max(0, Math.round((restMsLeft / restTotalMs) * 100)))
      : 0;
    const showFloatingRestBar = isRestActive && !isRestHeaderVisible;

    const sessionMuscleStats = (() => {
      const map = new Map<
        ExerciseMuscle,
        { muscle: ExerciseMuscle; doneSets: number; totalSets: number; doneVolumeKg: number }
      >();
      let totalDoneVolumeKg = 0;
      activeWorkout.exercises.forEach((exItem) => {
        const def = getExerciseById(exItem.exId, user);
        if (!def) return;
        const entry = map.get(def.muscle) || {
          muscle: def.muscle,
          doneSets: 0,
          totalSets: 0,
          doneVolumeKg: 0,
        };
        entry.totalSets += exItem.sets.length;
        exItem.sets.forEach((s) => {
          if (!s.done) return;
          entry.doneSets += 1;
          if (!def.isCardio) {
            const vol = Math.max(0, Number(s.weight) || 0) * Math.max(0, Number(s.reps) || 0);
            entry.doneVolumeKg += vol;
            totalDoneVolumeKg += vol;
          }
        });
        map.set(def.muscle, entry);
      });
      return {
        byMuscle: Array.from(map.values()),
        totalDoneVolumeKg: Math.round(totalDoneVolumeKg),
      };
    })();

    return (
      <div
        className={`flex flex-col gap-3.5 min-w-0 w-full max-w-full ${
          showFloatingRestBar ? 'pb-16' : ''
        }`}
      >
        <div
          ref={restHeaderRef}
          className="bg-gradient-to-r from-[#0A0B0F] to-[#0E1016] border border-[#38BDF8]/45 rounded-2xl p-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-bold text-[#8A92A2] tabular-nums">
              ⏱️ Tiempo activo · {doneSets}/{totalSets} series
            </div>
            <div className="text-2xl font-black text-[#FACC15] tabular-nums font-[family-name:var(--font-mono)]">
              {formatDuration(now - activeWorkout.startedAt)}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs font-bold text-[#8A92A2] tabular-nums">
              Descanso:{' '}
              <span
                className={`font-black ${
                  isRestActive ? 'text-[#38BDF8]' : 'text-[#8A92A2]'
                }`}
              >
                {restRemaining}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 justify-end">
              {[
                { label: '60s', sec: 60 },
                { label: '90s', sec: 90 },
                { label: '2m', sec: 120 },
              ].map((btn) => (
                <button
                  key={btn.sec}
                  type="button"
                  onClick={() => {
                    if (restSoundEnabled) unlockRestAudio();
                    lastBeepedRestEndRef.current = null;
                    onUpdateActiveWorkout((prev) => ({
                      ...prev,
                      restDuration: btn.sec,
                      restEndAt: Date.now() + btn.sec * 1000,
                    }));
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] hover:border-[#38BDF8]"
                >
                  {btn.label}
                </button>
              ))}
              <button
                type="button"
                aria-label={
                  restSoundEnabled
                    ? 'Silenciar aviso de descanso'
                    : 'Activar sonido de descanso'
                }
                title={
                  restSoundEnabled
                    ? 'Sonido de descanso activado'
                    : 'Sonido de descanso silenciado'
                }
                onClick={toggleRestSound}
                className={`min-h-[34px] min-w-[34px] px-2 rounded-lg border inline-flex items-center justify-center transition-colors ${
                  restSoundEnabled
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
                    : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                }`}
              >
                {restSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Detener descanso"
                onClick={() =>
                  onUpdateActiveWorkout((prev) => ({ ...prev, restEndAt: null }))
                }
                className="min-h-[34px] px-2.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 min-w-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black text-[#F1F5F9] truncate">
              {activeWorkout.name}
            </h2>
            {!cleanWorkoutMode && (
              <p className="text-xs text-[#8A92A2]">
                Autoguardado activo: puedes cerrar y volver sin perder tu sesión
              </p>
            )}
          </div>
          <div className="w-full sm:w-auto flex flex-wrap items-center sm:justify-end gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                const nextMode = !activeWorkout.circuitMode;
                setCircuitNextHint(null);
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  circuitMode: nextMode,
                }));
                onToast(
                  nextMode
                    ? '🔁 Modo Circuito activado: alterna ejercicios y descansa al cerrar la vuelta.'
                    : 'Modo Circuito desactivado.'
                );
              }}
              title="Activar modo circuito / superserie"
              className={`min-h-[38px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-w-fit transition-colors ${
                activeWorkout.circuitMode
                  ? 'bg-[#A855F7]/18 border-[#A855F7]/60 text-[#D8B4FE]'
                  : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span>{activeWorkout.circuitMode ? 'Circuito ON' : 'Circuito'}</span>
            </button>
            <button
              type="button"
              onClick={toggleCleanWorkoutMode}
              title={
                cleanWorkoutMode
                  ? 'Cambiar a vista completa con todos los detalles'
                  : 'Cambiar a vista limpia sin distracciones'
              }
              className={`min-h-[38px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-w-fit transition-colors ${
                cleanWorkoutMode
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#38BDF8]'
                  : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{cleanWorkoutMode ? 'Vista limpia' : 'Vista completa'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmPausedDiscard(false);
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  pausedForLater: true,
                  pausedAt: Date.now(),
                }));
                onToast('Sesión pausada. Te recordaremos retomarla al volver a Entrenar.');
              }}
              title="Dejar la rutina en pausa para continuar más tarde"
              className="min-h-[38px] px-2.5 rounded-xl bg-[#F59E0B]/12 border border-[#F59E0B]/40 text-[#FCD34D] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 min-w-fit"
            >
              <Pause className="w-3.5 h-3.5 shrink-0" />
              <span>Seguir luego</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(true)}
              className="min-h-[38px] px-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 hover:border-[#EF4444]/60 text-[#FCA5A5] text-xs font-bold whitespace-nowrap shrink-0 min-w-fit inline-flex items-center justify-center"
            >
              <span>Cancelar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const elapsedSec = Math.max(
                  1,
                  Math.floor((Date.now() - activeWorkout.startedAt) / 1000)
                );
                setFinishMinutesInput(String(Math.floor(elapsedSec / 60)));
                setFinishSecondsInput(String(elapsedSec % 60));
                setFinishModalOpen(true);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-black whitespace-nowrap shrink-0 min-w-fit shadow-[0_0_14px_rgba(29,78,216,0.26)]"
            >
              🏁 Terminar
            </button>
          </div>
        </div>

        {/* Semáforo Sueño vs RIR durante el entrenamiento con selector rápido de horas */}
        <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3.5 py-2.5 flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 mt-1 sm:mt-0"
                style={{
                  backgroundColor: sleepReadiness.color,
                  boxShadow: `0 0 8px ${sleepReadiness.color}`,
                }}
              />
              <Moon className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-[#F1F5F9] leading-snug">
                  {sleepReadiness.hoursLogged > 0
                    ? `Sueño hoy: ${sleepReadiness.hoursLogged} h`
                    : 'Sueño hoy: sin registro'}{' '}
                  <span className="text-[#8A92A2] font-semibold">
                    (rec. {sleepReadiness.recommendedRangeLabel})
                  </span>
                </div>
                {!cleanWorkoutMode && (
                  <p className="text-[11px] text-[#94A3B8] leading-snug mt-0.5">
                    {sleepReadiness.advice}
                  </p>
                )}
              </div>
            </div>
            <span
              className="text-xs font-black tabular-nums whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#07080B] border border-[#1B1E26] shrink-0"
              style={{ color: sleepReadiness.color }}
            >
              RIR hoy: {sleepReadiness.targetRirLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1B1E26]/70">
            <span className="text-[11px] font-bold text-[#8A92A2] shrink-0">
              Ajuste rápido:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                aria-label="Restar 0.5 horas de sueño"
                onClick={() => {
                  const next = Math.max(0, sleepReadiness.hoursLogged - 0.5);
                  const res = buildSleepHoursUpdate(user, next);
                  onUpdateWellness(res.nextWellness, res.bonusXp, res.toastMsg);
                }}
                className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[#CBD5E1] text-[11px] font-black inline-flex items-center justify-center gap-0.5 tabular-nums shrink-0"
              >
                <Minus className="w-3 h-3" />
                <span>0.5h</span>
              </button>
              {[5, 6, 6.5, 7, 7.5, 8, 9].map((presetH) => {
                const isSelected =
                  Math.abs(sleepReadiness.hoursLogged - presetH) < 0.05;
                return (
                  <button
                    key={presetH}
                    type="button"
                    aria-label={`Registrar ${presetH} horas de sueño`}
                    onClick={() => {
                      const res = buildSleepHoursUpdate(user, presetH);
                      onUpdateWellness(
                        res.nextWellness,
                        res.bonusXp,
                        res.toastMsg
                      );
                    }}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-extrabold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1] hover:border-[#38BDF8]/60'
                    }`}
                  >
                    {presetH}h
                  </button>
                );
              })}
              <button
                type="button"
                aria-label="Sumar 0.5 horas de sueño"
                onClick={() => {
                  const base =
                    sleepReadiness.hoursLogged > 0
                      ? sleepReadiness.hoursLogged
                      : 6.5;
                  const next = Math.min(16, base + 0.5);
                  const res = buildSleepHoursUpdate(user, next);
                  onUpdateWellness(res.nextWellness, res.bonusXp, res.toastMsg);
                }}
                className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[#CBD5E1] text-[11px] font-black inline-flex items-center justify-center gap-0.5 tabular-nums shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>0.5h</span>
              </button>
            </div>
          </div>
        </div>

        {/* Conteo simple de series y volumen por grupo muscular en la sesión */}
        {sessionMuscleStats.byMuscle.length > 0 && (
          <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3.5 py-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-extrabold text-[#CBD5E1]">
                Series y volumen por músculo
              </span>
              <span className="font-bold text-[#8A92A2] tabular-nums">
                {doneSets}/{totalSets} series ·{' '}
                <strong className="text-[#38BDF8]">
                  {sessionMuscleStats.totalDoneVolumeKg.toLocaleString('es-ES')} kg
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sessionMuscleStats.byMuscle.map((ms) => {
                const allDone = ms.totalSets > 0 && ms.doneSets >= ms.totalSets;
                return (
                  <span
                    key={ms.muscle}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tabular-nums ${
                      allDone
                        ? 'bg-[#22C55E]/12 border-[#22C55E]/40 text-[#4ADE80]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1]'
                    }`}
                  >
                    <span className="font-extrabold">{ms.muscle}</span>
                    <span className="text-[#38BDF8]">
                      {ms.doneSets}/{ms.totalSets}s
                    </span>
                    {ms.doneVolumeKg > 0 && (
                      <span className="text-[#8A92A2]">
                        · {Math.round(ms.doneVolumeKg).toLocaleString('es-ES')}kg
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {activeWorkout.circuitMode && activeWorkout.exercises.length >= 2 && (
          <div className="rounded-xl bg-[#A855F7]/10 border border-[#A855F7]/40 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0 flex items-center gap-2 text-[#E9D5FF]">
              <Repeat className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
              <span className="font-bold">
                Circuito / Superserie activo: alterna entre ejercicios y descansa al completar la vuelta.
              </span>
            </div>
            {activeWorkout.exercises.some((exItem) => !exItem.supersetGroup) && (
              <button
                type="button"
                onClick={() => {
                  onUpdateActiveWorkout((prevW) => ({
                    ...prevW,
                    exercises: prevW.exercises.map((exItem) => ({
                      ...exItem,
                      supersetGroup: exItem.supersetGroup || 'Circuito',
                    })),
                  }));
                  onToast('Todos los ejercicios quedaron enlazados al Circuito.');
                }}
                className="min-h-[30px] px-2.5 rounded-lg bg-[#A855F7]/25 border border-[#C084FC]/50 text-[11px] font-black text-[#F3E8FF] whitespace-nowrap"
              >
                Enlazar todos en Circuito
              </button>
            )}
          </div>
        )}

        {activeWorkout.exercises.length === 0 ? (
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-6 text-center">
            <p className="text-sm text-[#8A92A2] mb-4">
              Agrega tu primer ejercicio para comenzar a registrar series.
            </p>
            <button
              type="button"
              onClick={() => openSelector('active')}
              className="min-h-[46px] px-5 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#0369A1] text-[#030406] text-sm font-bold"
            >
              + Añadir Ejercicio
            </button>
          </div>
        ) : (
          <>
            <DraggableExerciseStrip
              items={activeWorkout.exercises}
              user={user}
              selectedIdx={Math.min(
                activeSelectedIdx,
                Math.max(0, activeWorkout.exercises.length - 1)
              )}
              onSelectIdx={(idx) => {
                setActiveSelectedIdx(idx);
                const cardEl = document.getElementById(`workout-ex-card-${idx}`);
                if (cardEl) {
                  cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
              }}
              onReorder={(fromIdx, toIdx) => {
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  exercises: reorderArrayItem(prevW.exercises, fromIdx, toIdx),
                }));
                setActiveSelectedIdx((prev) => {
                  if (prev === fromIdx) return toIdx;
                  if (fromIdx < prev && toIdx >= prev) return prev - 1;
                  if (fromIdx > prev && toIdx <= prev) return prev + 1;
                  return prev;
                });
              }}
              onAddClick={() => openSelector('active')}
              addLabel="Añadir"
            />
            <div className="w-full min-w-0 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {activeWorkout.exercises.map((item, exIdx) => {
              const ex = getExerciseById(item.exId, user);
              if (!ex) return null;
              const recentSessions = getRecentExerciseSessionsHistory(
                user,
                item.exId,
                ex.name,
                3
              );
              const prevHist = recentSessions[0] || null;
              const effectiveGroup =
                item.supersetGroup ||
                (activeWorkout.circuitMode && activeWorkout.exercises.length >= 2
                  ? 'Circuito'
                  : '');
              const groupStyle = effectiveGroup
                ? SUPERSET_GROUP_STYLES[effectiveGroup] || SUPERSET_GROUP_STYLES.Circuito
                : null;
              const globalBaseline = getGlobalExerciseBaseline(user, item.exId, {
                exName: ex.name,
                isCardio: ex.isCardio,
                isBodyweight: ex.isBodyweight,
              });
              const sessionHasPrior =
                item.baselineHasPrior ?? globalBaseline.hasPriorRecord;
              const priorPrBest = item.baselinePr ?? globalBaseline.bestPr;
              const prBest = Math.max(priorPrBest, globalBaseline.bestPr);
              const bestOneRm = getBestOneRmForExercise(
                user,
                item.exId,
                ex.isCardio,
                ex.name
              );
              const metricUnit = ex.isCardio
                ? 'min'
                : ex.isBodyweight && (!prevHist || prevHist.bestWeight === 0)
                ? 'reps'
                : 'kg';
              const prevBestMetric = prevHist
                ? ex.isCardio
                  ? prevHist.bestWeight
                  : ex.isBodyweight && prevHist.bestWeight === 0
                  ? prevHist.bestReps
                  : prevHist.bestWeight
                : 0;
              const overloadSuggestion = computeProgressiveOverloadSuggestion({
                exercise: ex,
                prevHist,
                targetReps: item.targetReps,
                sleepReadiness,
              });
              const lastRecordedWeight = getLastRecordedWeightFromHistory(prevHist);
              const totalPlannedSets = item.sets.length;
              const completedSetsCount = item.sets.filter((row) => row.done).length;
              const hasUnconfirmedSets = completedSetsCount < totalPlannedSets;
              const isExerciseCompleted =
                totalPlannedSets > 0 && completedSetsCount === totalPlannedSets;
              const noteKey = `${item.exId}_${exIdx}`;
              const persistentNote =
                item.notes !== undefined
                  ? item.notes
                  : user.exerciseNotes?.[ex.id] || '';
              const isNoteEditorOpen = Boolean(openNoteExKeys[noteKey]);
              const lastFilledSet = [...item.sets]
                .reverse()
                .find((row) => row.weight !== '' || row.reps !== '');

              const prevMaxWeight = prevHist
                ? Math.max(0, ...prevHist.sets.map((ps) => Number(ps.weight) || 0))
                : 0;
              const showRampUpSection = isMainCompoundRampUpExercise(ex);
              const rampKey = `${activeWorkout.startedAt}_${exIdx}_${item.exId}`;
              const isRampUpOpen = Boolean(expandedRampUpKeys[rampKey]);
              const enteredWorkingWeights = item.sets
                .map((row) => Number(row.weight))
                .filter((w) => Number.isFinite(w) && w > 0);
              const rampBaseWeight =
                enteredWorkingWeights.length > 0
                  ? Math.max(...enteredWorkingWeights)
                  : overloadSuggestion.suggestedWeight !== null &&
                    overloadSuggestion.suggestedWeight > 0
                  ? overloadSuggestion.suggestedWeight
                  : prevMaxWeight > 0
                  ? prevMaxWeight
                  : lastRecordedWeight !== null && lastRecordedWeight > 0
                  ? lastRecordedWeight
                  : 0;
              const rampBaseSource =
                enteredWorkingWeights.length > 0
                  ? 'Peso actual'
                  : overloadSuggestion.suggestedWeight !== null &&
                    overloadSuggestion.suggestedWeight > 0
                  ? 'Sugerido hoy'
                  : prevMaxWeight > 0 ||
                    (lastRecordedWeight !== null && lastRecordedWeight > 0)
                  ? 'Última sesión'
                  : '';
              const rampUpSets = showRampUpSection
                ? computeRampUpSets({
                    exercise: ex,
                    workingWeight: rampBaseWeight,
                  })
                : [];
              const prevMaxRepsAtTop = prevHist
                ? Math.max(
                    0,
                    ...prevHist.sets
                      .filter((ps) => (Number(ps.weight) || 0) === prevMaxWeight)
                      .map((ps) => Number(ps.reps) || 0)
                  )
                : 0;
              const prevBestSetOneRm =
                !ex.isCardio && prevHist
                  ? Math.max(
                      0,
                      ...prevHist.sets.map((ps) =>
                        calculateEstimated1RM(
                          Number(ps.weight) || 0,
                          Number(ps.reps) || 0
                        )
                      )
                    )
                  : 0;

              const liveEffectiveStatus = (() => {
                if (!prevHist) return null;
                let bestMatch: {
                  kind: 'beat_ctrl' | 'match_ctrl' | 'near_ctrl' | 'beat_pending' | 'live_near';
                  text: string;
                } | null = null;

                for (const row of item.sets) {
                  const w = Number(row.weight) || 0;
                  const r = Number(row.reps) || 0;
                  if (w <= 0 && !(ex.isBodyweight && r > 0)) continue;
                  if (r <= 0 && !ex.isCardio) continue;

                  const est1Rm =
                    !ex.isCardio && w > 0 ? calculateEstimated1RM(w, r) : 0;
                  const rirVal =
                    row.rir !== undefined && row.rir !== ''
                      ? Number(row.rir)
                      : null;
                  const minCtrlRir = sleepReadiness.avoidRirOne ? 2 : 1;
                  const controlledRir =
                    rirVal !== null && rirVal >= minCtrlRir && rirVal <= 4;

                  const beatsPrev =
                    (prevBestSetOneRm > 0 && est1Rm > prevBestSetOneRm) ||
                    (prevMaxWeight > 0 &&
                      (w > prevMaxWeight ||
                        (w === prevMaxWeight && r > prevMaxRepsAtTop))) ||
                    (ex.isBodyweight &&
                      prevMaxWeight === 0 &&
                      prevMaxRepsAtTop > 0 &&
                      r > prevMaxRepsAtTop) ||
                    (ex.isCardio && prevMaxWeight > 0 && w > prevMaxWeight);

                  const matchesPrev =
                    !beatsPrev &&
                    ((prevMaxWeight > 0 &&
                      w === prevMaxWeight &&
                      r >= prevMaxRepsAtTop) ||
                      (ex.isBodyweight &&
                        prevMaxWeight === 0 &&
                        prevMaxRepsAtTop > 0 &&
                        r >= prevMaxRepsAtTop) ||
                      (prevBestSetOneRm > 0 && est1Rm >= prevBestSetOneRm * 0.99));

                  const nearPrev =
                    !beatsPrev &&
                    !matchesPrev &&
                    ((prevBestSetOneRm > 0 && est1Rm >= prevBestSetOneRm * 0.95) ||
                      (prevMaxWeight > 0 &&
                        w >= prevMaxWeight * 0.95 &&
                        r >= Math.max(1, prevMaxRepsAtTop - 1)));

                  if (row.done) {
                    if (beatsPrev && controlledRir) {
                      return {
                        kind: 'beat_ctrl' as const,
                        text: `✓ Serie efectiva · Supera registro previo (RIR ${rirVal})`,
                      };
                    }
                    if (matchesPrev && controlledRir && !bestMatch) {
                      bestMatch = {
                        kind: 'match_ctrl',
                        text: `✓ Serie efectiva · Marca igualada con RIR ${rirVal}`,
                      };
                    } else if (nearPrev && controlledRir && !bestMatch) {
                      bestMatch = {
                        kind: 'near_ctrl',
                        text: `🎯 Marca muy cercana (${ex.isCardio ? `${w}m` : `${w}kg×${r}`} · RIR ${rirVal})`,
                      };
                    } else if ((beatsPrev || matchesPrev) && !bestMatch) {
                      bestMatch = {
                        kind: 'beat_pending',
                        text: beatsPrev
                          ? `⚡ Supera registro previo · marca RIR ${sleepReadiness.targetRirLabel}`
                          : `⚡ Marca igualada · marca RIR ${sleepReadiness.targetRirLabel}`,
                      };
                    }
                  } else if ((beatsPrev || matchesPrev || nearPrev) && !bestMatch) {
                    bestMatch = {
                      kind: 'live_near',
                      text: beatsPrev
                        ? `🎯 En zona de nueva marca${controlledRir ? ` (RIR ${rirVal})` : ''}`
                        : `🎯 Marca cercana al registro previo${controlledRir ? ` (RIR ${rirVal})` : ''}`,
                    };
                  }
                }
                return bestMatch;
              })();

              return (
                <article
                  id={`workout-ex-card-${exIdx}`}
                  key={`${item.exId}_${exIdx}`}
                  onClick={() => setActiveSelectedIdx(exIdx)}
                  className={`min-w-0 w-full max-w-full overflow-hidden border rounded-2xl p-3.5 sm:p-4 transition-all ${
                    isExerciseCompleted
                      ? 'bg-[#08130D] border-[#22C55E] shadow-[0_0_20px_rgba(34,197,94,0.16)]'
                      : groupStyle
                      ? `bg-[#0A0B0F] ${groupStyle.border} ${
                          activeSelectedIdx === exIdx ? 'ring-1 ring-[#38BDF8]/40' : ''
                        }`
                      : activeSelectedIdx === exIdx
                      ? 'bg-[#0A0B0F] border-[#38BDF8]/50'
                      : 'bg-[#0A0B0F] border-[#1B1E26]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3
                          className={`text-sm sm:text-base font-extrabold leading-snug ${
                            isExerciseCompleted ? 'text-[#DCFCE7]' : 'text-[#F1F5F9]'
                          }`}
                        >
                          {ex.name}
                        </h3>
                        {isExerciseCompleted && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-[#22C55E]/20 border border-[#22C55E]/65 text-[#4ADE80] whitespace-nowrap">
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>
                              Completado ({completedSetsCount}/{totalPlannedSets})
                            </span>
                          </span>
                        )}
                        {groupStyle && (
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${groupStyle.badge}`}
                          >
                            {groupStyle.label}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8A92A2] mt-1 tabular-nums">
                        <span className="text-[#38BDF8] font-semibold">
                          {ex.muscle}
                        </span>
                        {!cleanWorkoutMode && ` · ${ex.type}`}
                        {!isExerciseCompleted && totalPlannedSets > 0 && (
                          <span className="text-[#94A3B8] font-semibold">
                            {' '}
                            · {completedSetsCount}/{totalPlannedSets} series
                          </span>
                        )}
                        {prBest > 0 && (
                          <span className="text-[#FACC15] font-bold">
                            {' '}
                            · 🏆 PR {prBest}
                            {ex.isCardio ? ' min' : ' kg'}
                          </span>
                        )}
                        {!cleanWorkoutMode && !ex.isCardio && bestOneRm > 0 && (
                          <span className="text-[#38BDF8] font-bold">
                            {' '}
                            · 🏅 1RM {bestOneRm} kg
                          </span>
                        )}
                      </div>
                      {liveEffectiveStatus && (
                        <div
                          className={`mt-1.5 inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-bold leading-snug ${
                            liveEffectiveStatus.kind === 'beat_ctrl'
                              ? 'bg-[#22C55E]/12 border-[#22C55E]/40 text-[#4ADE80]'
                              : liveEffectiveStatus.kind === 'match_ctrl'
                              ? 'bg-[#0EA5E9]/12 border-[#38BDF8]/40 text-[#7DD3FC]'
                              : liveEffectiveStatus.kind === 'near_ctrl' ||
                                liveEffectiveStatus.kind === 'live_near'
                              ? 'bg-[#0EA5E9]/8 border-[#38BDF8]/30 text-[#93C5FD]'
                              : 'bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#FCD34D]'
                          }`}
                        >
                          {liveEffectiveStatus.text}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Cambiar grupo de circuito o superserie para ${ex.name}`}
                        title="Enlazar en Superserie o Circuito (toca para alternar)"
                        onClick={(e) => {
                          e.stopPropagation();
                          const cur = item.supersetGroup || '';
                          const curIdx = SUPERSET_GROUP_OPTIONS.indexOf(
                            cur as (typeof SUPERSET_GROUP_OPTIONS)[number]
                          );
                          const nextVal =
                            SUPERSET_GROUP_OPTIONS[
                              (curIdx + 1) % SUPERSET_GROUP_OPTIONS.length
                            ];
                          onUpdateActiveWorkout((prevW) => ({
                            ...prevW,
                            exercises: prevW.exercises.map((exItem, i) =>
                              i === exIdx
                                ? { ...exItem, supersetGroup: nextVal || undefined }
                                : exItem
                            ),
                          }));
                        }}
                        className={`min-h-[38px] px-2 flex items-center justify-center gap-1 rounded-lg border text-[10.5px] font-extrabold transition-colors ${
                          item.supersetGroup
                            ? 'bg-[#A855F7]/15 border-[#A855F7]/50 text-[#D8B4FE]'
                            : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">
                          {item.supersetGroup || 'Sup.'}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Notas rápidas de ${ex.name}`}
                        title="Nota rápida del ejercicio (asiento, tips, molestias)"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenNoteExKeys((prev) => ({
                            ...prev,
                            [noteKey]: !prev[noteKey],
                          }));
                        }}
                        className={`min-h-[38px] px-2.5 flex items-center justify-center gap-1 rounded-lg border text-[11px] font-extrabold transition-colors ${
                          isNoteEditorOpen || persistentNote.trim()
                            ? 'bg-[#FACC15]/12 border-[#FACC15]/45 text-[#FACC15]'
                            : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <StickyNote className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">Nota</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Ver animación de cómo se hace ${ex.name}`}
                        title="Ver animación de cómo se hace el ejercicio"
                        onClick={() => setTutorialExId(ex.id)}
                        className="min-h-[38px] px-2.5 flex items-center justify-center gap-1 rounded-lg bg-[#38BDF8]/12 border border-[#38BDF8]/40 text-[#38BDF8] hover:border-[#38BDF8] text-[11px] font-extrabold"
                      >
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">Técnica</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Quitar ${ex.name}`}
                        onClick={() =>
                          onUpdateActiveWorkout((prevW) => {
                            const nextEx = [...prevW.exercises];
                            nextEx.splice(exIdx, 1);
                            return { ...prevW, exercises: nextEx };
                          })
                        }
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#FCA5A5] text-xs font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Notas rápidas por ejercicio (persistidas en localStorage por exId) */}
                  {(isNoteEditorOpen || persistentNote.trim().length > 0) && (
                    <div className="mt-2">
                      {isNoteEditorOpen ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={persistentNote}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              onUpdateActiveWorkout((prevW) => ({
                                ...prevW,
                                exercises: prevW.exercises.map((exItem, i) =>
                                  i === exIdx ? { ...exItem, notes: nextVal } : exItem
                                ),
                              }));
                              onSaveExerciseNote?.(ex.id, nextVal);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setOpenNoteExKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: false,
                                }));
                              }
                            }}
                            placeholder="Ej: asiento nivel 4, agarre ancho, cuidar hombro..."
                            aria-label={`Nota rápida para ${ex.name}`}
                            className="flex-1 min-h-[36px] bg-[#07080B] border border-[#FACC15]/45 rounded-lg px-2.5 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#FACC15]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setOpenNoteExKeys((prev) => ({
                                ...prev,
                                [noteKey]: false,
                              }))
                            }
                            className="min-h-[36px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] text-[11px] font-bold text-[#FACC15] shrink-0"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenNoteExKeys((prev) => ({
                              ...prev,
                              [noteKey]: true,
                            }))
                          }
                          className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#FACC15]/30 hover:border-[#FACC15]/60 text-[11px] text-[#FDE68A] flex items-center justify-between gap-2"
                        >
                          <span className="truncate">📝 {persistentNote}</span>
                          <span className="text-[10px] font-bold text-[#8A92A2] shrink-0">
                            Editar
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {cleanWorkoutMode ? (
                    prevHist && (
                      <div className="mt-2 px-3 py-1.5 rounded-xl bg-[#07080B] border border-[#38BDF8]/30 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                        <span className="text-[#38BDF8] font-bold">
                          📈 Última vez:{' '}
                          {prevBestMetric > 0
                            ? `${prevBestMetric} ${metricUnit}`
                            : `${prevHist.sets.length} series`}
                        </span>
                        {sessionHasPrior && priorPrBest > 0 && (
                          <span className="text-[#FACC15] font-extrabold">
                            Meta PR: &gt; {priorPrBest} {metricUnit}
                          </span>
                        )}
                      </div>
                    )
                  ) : prevHist ? (
                    <div className="mt-2.5 px-3 py-2 rounded-xl bg-[#07080B] border border-[#38BDF8]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#38BDF8] font-bold tabular-nums">
                        📈 Última vez:{' '}
                        {prevBestMetric > 0
                          ? `Máx ${prevBestMetric} ${metricUnit}`
                          : `${prevHist.sets.length} series`}
                      </span>
                      <span className="text-[#FACC15] font-extrabold tabular-nums">
                        {sessionHasPrior && priorPrBest > 0
                          ? `⚡ Supera ${priorPrBest} ${metricUnit} (+15 XP y +6 ${SECONDARY_CURRENCY_ICON})`
                          : `⚡ Supera tu récord (+15 XP y +6 ${SECONDARY_CURRENCY_ICON})`}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2.5 px-3 py-2 rounded-xl bg-[#07080B] border border-[#1B1E26] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#8A92A2] font-semibold">
                        🏅 1.ª sesión: guardaremos tu marca base de PR y 1RM
                      </span>
                      <span className="text-[#38BDF8] font-bold">
                        Sin bono extra hoy
                      </span>
                    </div>
                  )}

                  {/* Historial de las últimas 2-3 sesiones en un vistazo */}
                  {recentSessions.length > 0 && (
                    <div className="mt-2 px-3 py-2 rounded-xl bg-[#07080B] border border-[#1B1E26] flex flex-col gap-1.5 min-w-0 w-full text-[11px] tabular-nums">
                      <span className="text-[#8A92A2] font-bold">
                        Últimas sesiones ({recentSessions.length}):
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {recentSessions.map((sess, rIdx) => {
                          const topSet =
                            [...sess.sets].sort(
                              (a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0)
                            )[0] || sess.sets[0];
                          const dateLabel = new Date(sess.date).toLocaleDateString(
                            'es-ES',
                            { day: '2-digit', month: '2-digit' }
                          );
                          const wPart =
                            topSet && topSet.weight !== ''
                              ? `${topSet.weight}${ex.isCardio ? ' m' : ' kg'}`
                              : ex.isBodyweight
                              ? 'PC'
                              : '—';
                          const rPart =
                            topSet && topSet.reps !== '' ? ` × ${topSet.reps}` : '';
                          const rirPart =
                            !cleanWorkoutMode &&
                            topSet &&
                            topSet.rir !== undefined &&
                            topSet.rir !== ''
                              ? ` · RIR ${topSet.rir}`
                              : '';
                          return (
                            <span
                              key={`${sess.date}_${rIdx}`}
                              className={`px-2.5 py-1 rounded-lg border leading-snug whitespace-normal sm:whitespace-nowrap break-words max-w-full ${
                                rIdx === 0
                                  ? 'bg-[#0EA5E9]/10 border-[#38BDF8]/40 text-[#E0F2FE] font-bold'
                                  : 'bg-[#0A0B0F] border-[#1B1E26] text-[#94A3B8] font-semibold'
                              }`}
                            >
                              {dateLabel}: {wPart}
                              {rPart}
                              {rirPart}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sugerencia de sobrecarga progresiva (orientativa y editable) */}
                  <div className="mt-2 px-3 py-2 rounded-xl bg-[#07080B] border border-[#1B1E26] flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TrendingUp
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: overloadSuggestion.accentColor }}
                        />
                        <span
                          className="text-[11px] font-black uppercase tracking-wide"
                          style={{ color: overloadSuggestion.accentColor }}
                        >
                          {overloadSuggestion.badge}
                        </span>
                        <span className="text-[10px] text-[#64748B] font-semibold">
                          · orientativo
                        </span>
                      </div>
                      {overloadSuggestion.suggestedWeight !== null &&
                        (overloadSuggestion.suggestedWeight > 0 ||
                          ex.isBodyweight) &&
                        hasUnconfirmedSets && (
                          <button
                            type="button"
                            onClick={() => {
                              const targetW = overloadSuggestion.suggestedWeight!;
                              onUpdateActiveWorkout((prevW) => {
                                const hasEmptyPending = item.sets.some(
                                  (r) => !r.done && r.weight === ''
                                );
                                const nextEx = prevW.exercises.map((exItem, i) =>
                                  i !== exIdx
                                    ? exItem
                                    : {
                                        ...exItem,
                                        sets: exItem.sets.map((setRow) => {
                                          if (setRow.done) return setRow;
                                          if (hasEmptyPending && setRow.weight !== '') {
                                            return setRow;
                                          }
                                          return {
                                            ...setRow,
                                            weight: targetW,
                                          };
                                        }),
                                      }
                                );
                                return { ...prevW, exercises: nextEx };
                              });
                              onToast(
                                `Carga orientativa aplicada (${targetW} ${
                                  ex.isCardio ? 'min' : 'kg'
                                }). Puedes editarla libremente.`
                              );
                            }}
                            className="min-h-[26px] px-2.5 rounded-lg bg-[#101218] border border-[#38BDF8]/40 text-[11px] font-extrabold text-[#38BDF8] hover:border-[#38BDF8] whitespace-nowrap"
                          >
                            Aplicar {overloadSuggestion.suggestedWeight}{' '}
                            {ex.isCardio ? 'min' : 'kg'}
                          </button>
                        )}
                    </div>
                    <div className="text-xs font-extrabold text-[#F1F5F9]">
                      {overloadSuggestion.headline}
                    </div>
                    {!cleanWorkoutMode && (
                      <p className="text-[11px] text-[#94A3B8] leading-snug">
                        {overloadSuggestion.detail}
                      </p>
                    )}
                  </div>

                  {/* Ramp up desplegable (plegado por defecto, solo ejercicios principales y multiarticulares) */}
                  {showRampUpSection && (
                    <div className="mt-2 rounded-xl bg-[#07080B] border border-[#F59E0B]/30 overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isRampUpOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedRampUpKeys((prev) => ({
                            ...prev,
                            [rampKey]: !prev[rampKey],
                          }));
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#101218]/70 transition-colors"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <Flame className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                          <span className="text-[11px] font-black uppercase tracking-wide text-[#FCD34D]">
                            Ramp up
                          </span>
                          <span className="text-[10px] font-semibold text-[#94A3B8]">
                            · Aproximación
                          </span>
                          {rampUpSets.length > 0 ? (
                            <span className="text-[10.5px] font-extrabold text-[#FDE68A] tabular-nums">
                              ({rampUpSets[0].weight} →{' '}
                              {rampUpSets[rampUpSets.length - 1].weight} kg)
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#64748B]">
                              (ingresa peso para calcular)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#F59E0B]/12 border border-[#F59E0B]/30 text-[#FBBF24]">
                            No suma
                          </span>
                          <ChevronRight
                            className={`w-3.5 h-3.5 text-[#FCD34D] transition-transform duration-200 ${
                              isRampUpOpen ? 'rotate-90' : ''
                            }`}
                          />
                        </div>
                      </button>

                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                          isRampUpOpen
                            ? 'grid-rows-[1fr] opacity-100'
                            : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-3 pb-2.5 pt-1 border-t border-[#1B1E26]/80 flex flex-col gap-1.5">
                            {rampUpSets.length > 0 ? (
                              <>
                                <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] text-[#94A3B8] tabular-nums">
                                  <span>
                                    Base:{' '}
                                    <strong className="text-[#F1F5F9]">
                                      {rampBaseWeight} kg
                                    </strong>{' '}
                                    · {rampBaseSource}
                                  </span>
                                  <span className="text-[#64748B]">
                                    Calentamiento progresivo · no cuenta como serie
                                    efectiva
                                  </span>
                                </div>
                                <div className="flex flex-col gap-1">
                                  {rampUpSets.map((step) => {
                                    const stepCheckKey = `${rampKey}_s${step.stepNumber}`;
                                    const stepChecked = Boolean(
                                      checkedRampUpSteps[stepCheckKey]
                                    );
                                    return (
                                      <div
                                        key={step.stepNumber}
                                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] tabular-nums transition-colors ${
                                          stepChecked
                                            ? 'bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#FDE68A]'
                                            : 'bg-[#0A0B0F] border-[#1B1E26] text-[#E2E8F0]'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#FBBF24] min-w-[36px] text-center">
                                            {step.pct}%
                                          </span>
                                          <span className="font-extrabold text-[#F1F5F9]">
                                            {step.weight} kg
                                          </span>
                                          <span className="text-[#94A3B8] font-bold">
                                            × {step.repsLabel}
                                          </span>
                                          <span className="hidden sm:inline text-[10px] text-[#64748B]">
                                            · {step.focusNote}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          aria-label={`Marcar aproximación ${step.pct}% (${step.weight} kg)`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setCheckedRampUpSteps((prev) => ({
                                              ...prev,
                                              [stepCheckKey]: !prev[stepCheckKey],
                                            }));
                                          }}
                                          className={`min-h-[24px] min-w-[26px] px-1.5 rounded-md border text-[10px] font-black flex items-center justify-center transition-colors shrink-0 ${
                                            stepChecked
                                              ? 'bg-[#F59E0B] border-[#F59E0B] text-[#030406]'
                                              : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:border-[#F59E0B]/50'
                                          }`}
                                        >
                                          ✓
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </>
                            ) : (
                              <p className="text-[11px] text-[#94A3B8] leading-snug py-0.5">
                                Ingresa tu peso de trabajo (kg) en las series de
                                abajo para calcular al instante los escalones de
                                aproximación (~40%, ~60%, ~75%, ~85%).
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Press Banca — Método Bilbo (desplegable compacto, sin calentamiento extra) */}
                  {isPressBancaExercise(ex) && (() => {
                    const isBilboOpen = Boolean(bilboOpenKeys[rampKey]);
                    const cycleEntries = getBilboCycleEntries(bilboState);
                    const sessionNum = cycleEntries.length + 1;
                    const recentEntries = cycleEntries.slice(-4).reverse();
                    const halfRmPreview = computeBilboStartWeight(
                      bilboState.rmKg,
                      bilboState.roundingStepKg
                    );
                    const latestEstimated1Rm =
                      cycleEntries.length > 0
                        ? cycleEntries[cycleEntries.length - 1].estimated1RmKg
                        : bilboState.rmKg;

                    return (
                      <div className="mt-2 rounded-xl bg-[#07080B] border border-[#38BDF8]/35 overflow-hidden">
                        <button
                          type="button"
                          aria-expanded={isBilboOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBilboOpenKeys((prev) => ({
                              ...prev,
                              [rampKey]: !prev[rampKey],
                            }));
                          }}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#101218]/70 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-xs">⚡</span>
                            <span className="text-[11px] font-black uppercase tracking-wide text-[#38BDF8]">
                              Método Bilbo
                            </span>
                            <span className="text-[10.5px] font-extrabold text-[#F1F5F9] tabular-nums">
                              · {bilboState.currentWeightKg} kg
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[9.5px] font-black px-1.5 py-0.5 rounded border tabular-nums ${
                                bilboState.cycleCompleted
                                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                                  : 'bg-[#38BDF8]/12 border-[#38BDF8]/35 text-[#7DD3FC]'
                              }`}
                            >
                              {bilboState.cycleCompleted
                                ? `Ciclo ${bilboState.cycleNumber} ✓`
                                : `Ciclo ${bilboState.cycleNumber} · S.${sessionNum}`}
                            </span>
                            <ChevronRight
                              className={`w-3.5 h-3.5 text-[#38BDF8] transition-transform duration-200 ${
                                isBilboOpen ? 'rotate-90' : ''
                              }`}
                            />
                          </div>
                        </button>

                        {isBilboOpen && (
                          <div
                            className="px-3 pb-3 pt-2 border-t border-[#1B1E26] space-y-2.5 text-xs"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="text-[10.5px] text-slate-300 leading-snug">
                              1 serie explosiva al máximo (objetivo &gt;15 reps). Sube{' '}
                              <strong className="text-sky-300">+{bilboState.incrementKg} kg</strong>{' '}
                              cada sesión hasta hacer ≤15 reps.
                            </div>

                            {/* RM & 50% Calculation + Rounding */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div className="rounded-lg bg-[#0A0B0F] border border-[#1B1E26] p-2 space-y-1.5">
                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                  <span>Tu 1RM Press Banca (kg)</span>
                                  <div className="inline-flex gap-1">
                                    {([2.5, 0.5] as const).map((step) => (
                                      <button
                                        key={step}
                                        type="button"
                                        onClick={() =>
                                          commitBilboState(
                                            updateBilboRoundingStep(bilboState, step)
                                          )
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-black border ${
                                          bilboState.roundingStepKg === step
                                            ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#7DD3FC]'
                                            : 'bg-[#07080B] border-[#1B1E26] text-slate-400'
                                        }`}
                                      >
                                        ±{step}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.5"
                                    min="1"
                                    value={bilboRmInput}
                                    onChange={(e) => {
                                      setBilboRmInput(e.target.value);
                                      setBilboError(null);
                                    }}
                                    className="w-20 min-h-[32px] px-2 rounded-lg bg-[#07080B] border border-[#1B1E26] text-xs font-black text-white tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const parsed = validatePositiveBilboNumber(bilboRmInput);
                                      if (parsed === null) {
                                        setBilboError('Ingresa un RM positivo válido (mayor a 0).');
                                        return;
                                      }
                                      const next = updateBilboRm(bilboState, parsed);
                                      if (!next) {
                                        setBilboError('Ingresa un RM positivo válido (mayor a 0).');
                                        return;
                                      }
                                      commitBilboState(next);
                                      setBilboError(null);
                                      onToast(
                                        `⚡ Bilbo: 50% de ${next.rmKg} kg = ${next.currentWeightKg} kg`
                                      );
                                    }}
                                    className="min-h-[32px] px-2.5 rounded-lg bg-[#101218] border border-[#38BDF8]/45 text-[11px] font-black text-[#38BDF8] hover:border-[#38BDF8]"
                                  >
                                    Fijar RM
                                  </button>
                                </div>
                              </div>

                              <div className="rounded-lg bg-[#0A0B0F] border border-[#1B1E26] p-2 flex flex-col justify-between gap-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-slate-400">
                                    Carga objetivo hoy
                                  </span>
                                  <span className="text-[10px] text-slate-500 tabular-nums">
                                    50% = {halfRmPreview} kg
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-base font-black text-[#FACC15] tabular-nums">
                                    {bilboState.currentWeightKg} kg
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateActiveWorkout((prevW) => ({
                                        ...prevW,
                                        exercises: prevW.exercises.map((exItem, i) =>
                                          i !== exIdx
                                            ? exItem
                                            : {
                                                ...exItem,
                                                sets: exItem.sets.map((sRow, sI) =>
                                                  sI === 0 && !sRow.done
                                                    ? {
                                                        ...sRow,
                                                        weight: bilboState.currentWeightKg,
                                                      }
                                                    : sRow
                                                ),
                                              }
                                        ),
                                      }));
                                      onToast(
                                        `⚡ Peso Bilbo (${bilboState.currentWeightKg} kg) aplicado a Serie 1.`
                                      );
                                    }}
                                    className="min-h-[30px] px-2.5 rounded-lg bg-[#FACC15] text-[#030406] text-[10.5px] font-black whitespace-nowrap"
                                  >
                                    Aplicar a Serie 1
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Increment & Explosive Set Logger */}
                            <div className="rounded-lg bg-[#0A0B0F] border border-[#1B1E26] p-2 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[10px] font-bold text-slate-400">
                                  Subida por sesión:
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  {BILBO_INCREMENT_PRESETS.map((inc) => (
                                    <button
                                      key={inc}
                                      type="button"
                                      onClick={() => {
                                        const next = updateBilboIncrement(bilboState, inc);
                                        if (next) commitBilboState(next);
                                        setBilboError(null);
                                      }}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black border tabular-nums ${
                                        bilboState.incrementKg === inc
                                          ? 'bg-[#38BDF8] text-[#030406] border-[#38BDF8]'
                                          : 'bg-[#07080B] border-[#1B1E26] text-slate-300'
                                      }`}
                                    >
                                      +{inc}
                                    </button>
                                  ))}
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.25"
                                    min="0.25"
                                    placeholder="Otro"
                                    value={bilboCustomIncInput}
                                    onChange={(e) => {
                                      setBilboCustomIncInput(e.target.value);
                                      const val = Number(e.target.value);
                                      if (Number.isFinite(val) && val > 0) {
                                        const next = updateBilboIncrement(bilboState, val);
                                        if (next) commitBilboState(next);
                                        setBilboError(null);
                                      }
                                    }}
                                    className="w-14 px-1.5 py-0.5 rounded bg-[#07080B] border border-[#1B1E26] text-[10px] font-bold text-white tabular-nums"
                                  />
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="1"
                                  placeholder="Reps explosivas"
                                  value={bilboRepsInput}
                                  onChange={(e) => {
                                    setBilboRepsInput(e.target.value);
                                    setBilboError(null);
                                  }}
                                  className="flex-1 min-w-[115px] min-h-[34px] px-2.5 rounded-lg bg-[#07080B] border border-[#1B1E26] text-xs font-black text-white tabular-nums"
                                />
                                <button
                                  type="button"
                                  disabled={bilboState.cycleCompleted}
                                  onClick={() => {
                                    const res = logBilboExplosiveSet(
                                      bilboState,
                                      Number(bilboRepsInput)
                                    );
                                    if (!res.ok) {
                                      setBilboError(res.error);
                                      return;
                                    }
                                    commitBilboState(res.state);
                                    setBilboRepsInput('');
                                    setBilboError(null);
                                    if (res.cycleEndedNow) {
                                      const est = estimateBilbo1RM(
                                        res.entry.weightKg,
                                        res.entry.reps
                                      );
                                      setBilboNewCycleRmInput(String(est));
                                      onToast(
                                        `🏁 ¡Ciclo Bilbo ${res.state.cycleNumber} completado con ${res.entry.reps} reps! 1RM est: ${est} kg.`
                                      );
                                    } else {
                                      onToast(
                                        `⚡ Serie Bilbo registrada (${res.entry.weightKg} kg × ${res.entry.reps}). Próxima: ${res.state.currentWeightKg} kg.`
                                      );
                                    }
                                  }}
                                  className="min-h-[34px] px-3 rounded-lg bg-[#38BDF8] disabled:opacity-50 text-[#030406] text-[11px] font-black whitespace-nowrap"
                                >
                                  Registrar serie
                                </button>
                                {bilboState.entries.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = undoLastBilboEntry(bilboState);
                                      if (!res.ok) {
                                        setBilboError(res.error);
                                        return;
                                      }
                                      commitBilboState(res.state);
                                      setBilboError(null);
                                    }}
                                    className="min-h-[34px] px-2.5 rounded-lg bg-[#07080B] border border-[#1B1E26] text-[10.5px] font-bold text-slate-300 hover:text-white inline-flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    Deshacer último
                                  </button>
                                )}
                              </div>

                              {bilboError && (
                                <div className="text-[11px] font-bold text-rose-400">
                                  {bilboError}
                                </div>
                              )}
                            </div>

                            {/* Cycle Completed Banner -> Start New Cycle */}
                            {bilboState.cycleCompleted && (
                              <div className="rounded-lg border border-emerald-400/50 bg-emerald-950/25 p-2.5 space-y-2">
                                <div className="text-[11px] font-black text-emerald-300">
                                  🏁 Ciclo {bilboState.cycleNumber} completado (≤15 reps). Inicia el siguiente ciclo al 50% de tu nuevo RM:
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.5"
                                    min="1"
                                    placeholder={String(latestEstimated1Rm)}
                                    value={bilboNewCycleRmInput}
                                    onChange={(e) => {
                                      setBilboNewCycleRmInput(e.target.value);
                                      setBilboError(null);
                                    }}
                                    className="w-24 min-h-[34px] px-2 rounded-lg bg-[#07080B] border border-emerald-400/40 text-xs font-black text-white tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const raw =
                                        bilboNewCycleRmInput.trim() ||
                                        String(latestEstimated1Rm);
                                      const res = startNewBilboCycle(
                                        bilboState,
                                        Number(raw)
                                      );
                                      if (!res.ok) {
                                        setBilboError(res.error);
                                        return;
                                      }
                                      commitBilboState(res.state);
                                      setBilboRmInput(String(res.state.rmKg));
                                      setBilboNewCycleRmInput('');
                                      setBilboError(null);
                                      onToast(
                                        `🔥 ¡Ciclo Bilbo ${res.state.cycleNumber} iniciado! 50% de ${res.state.rmKg} kg = ${res.state.currentWeightKg} kg.`
                                      );
                                    }}
                                    className="min-h-[34px] px-3 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-black"
                                  >
                                    Nuevo ciclo con nuevo RM
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Compact Recent Bilbo Log */}
                            {recentEntries.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                                <span className="text-slate-400 font-bold">Historial ciclo:</span>
                                {recentEntries.map((ent) => (
                                  <span
                                    key={ent.id}
                                    className="px-2 py-0.5 rounded bg-[#0A0B0F] border border-[#1B1E26] text-slate-200 font-bold"
                                  >
                                    S.{ent.sessionNumber}: {ent.weightKg}kg × {ent.reps}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Calculadora de discos por lado (ejercicios con barra) */}
                  {isBarbellExercise(ex) && (() => {
                    const isPlateOpen = Boolean(plateCalcOpenKeys[rampKey]);
                    const barKg = plateCalcBarByKey[rampKey] ?? 20;
                    const defaultTarget =
                      rampBaseWeight > 0
                        ? rampBaseWeight
                        : Number(item.sets[0]?.weight) || 60;
                    const rawTargetStr =
                      plateCalcWeightByKey[rampKey] ?? String(defaultTarget);
                    const parsedTarget = Math.max(0, Number(rawTargetStr) || 0);
                    const plateCalc = calculatePlatesPerSide(parsedTarget, barKg);

                    return (
                      <div className="mt-2 rounded-xl bg-[#07080B] border border-[#A855F7]/30 overflow-hidden">
                        <button
                          type="button"
                          aria-expanded={isPlateOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlateCalcOpenKeys((prev) => ({
                              ...prev,
                              [rampKey]: !prev[rampKey],
                            }));
                          }}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#101218]/70 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-xs">🏋️</span>
                            <span className="text-[11px] font-black uppercase tracking-wide text-[#C084FC]">
                              Discos por lado
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-300 tabular-nums">
                              · {parsedTarget} kg (barra {barKg} kg)
                            </span>
                          </div>
                          <ChevronRight
                            className={`w-3.5 h-3.5 text-[#C084FC] transition-transform duration-200 ${
                              isPlateOpen ? 'rotate-90' : ''
                            }`}
                          />
                        </button>

                        {isPlateOpen && (
                          <div
                            className="px-3 pb-2.5 pt-2 border-t border-[#1B1E26] space-y-2 text-xs"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-slate-400">
                                  Total kg:
                                </span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.5"
                                  min="0"
                                  value={rawTargetStr}
                                  onChange={(e) =>
                                    setPlateCalcWeightByKey((prev) => ({
                                      ...prev,
                                      [rampKey]: e.target.value,
                                    }))
                                  }
                                  className="w-20 min-h-[30px] px-2 rounded-lg bg-[#0A0B0F] border border-[#1B1E26] text-xs font-black text-white tabular-nums"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-slate-400">
                                  Barra:
                                </span>
                                {BAR_WEIGHT_PRESETS_KG.map((bw) => (
                                  <button
                                    key={bw}
                                    type="button"
                                    onClick={() =>
                                      setPlateCalcBarByKey((prev) => ({
                                        ...prev,
                                        [rampKey]: bw,
                                      }))
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-black border tabular-nums ${
                                      barKg === bw
                                        ? 'bg-[#A855F7] text-slate-950 border-[#A855F7]'
                                        : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-300'
                                    }`}
                                  >
                                    {bw}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {plateCalc.plates.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                                <span className="text-[10.5px] font-bold text-slate-300">
                                  Por lado:
                                </span>
                                {plateCalc.plates.map((pl) => (
                                  <span
                                    key={pl.weightKg}
                                    className="px-2 py-0.5 rounded-lg border text-[11px] font-black text-white"
                                    style={{
                                      borderColor: `${pl.color}88`,
                                      backgroundColor: `${pl.color}22`,
                                    }}
                                  >
                                    {pl.count} × {pl.weightKg} kg
                                  </span>
                                ))}
                                <span className="text-[10px] text-slate-400 ml-auto">
                                  Cargado: {plateCalc.loadedTotalKg} kg
                                </span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400">
                                {plateCalc.barOnly
                                  ? `Solo barra (${barKg} kg) — sin discos adicionales.`
                                  : 'Ingresa un peso mayor a la barra.'}
                              </div>
                            )}

                            {plateCalc.remainderPerSideKg > 0 && (
                              <div className="text-[10px] text-amber-300 font-semibold">
                                Resto sin cubrir por lado: {plateCalc.remainderPerSideKg} kg (disco mínimo 1.25 kg)
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-[30px_minmax(0,1fr)_minmax(56px,70px)_minmax(52px,66px)_38px] sm:grid-cols-[38px_minmax(0,1fr)_76px_76px_44px] gap-1 sm:gap-1.5 items-center mt-3 text-[11px] font-bold text-[#8A92A2] text-center">
                    <div>Serie</div>
                    <div className="min-w-0 truncate">Anterior</div>
                    <div>
                      {ex.isCardio
                        ? 'Min'
                        : ex.isBodyweight
                        ? 'Lastre'
                        : 'Peso kg'}
                    </div>
                    <div>{ex.isCardio ? 'Km/Nv' : 'Reps'}</div>
                    <div>✓</div>
                  </div>

                  <div className="flex flex-col gap-1.5 mt-1.5">
                    {item.sets.map((s, sIdx) => {
                      const prevSet =
                        prevHist?.sets[sIdx] ||
                        (prevHist && prevHist.sets.length > 0
                          ? prevHist.sets[prevHist.sets.length - 1]
                          : null);
                      const prevSetLabel = prevSet
                        ? `${prevSet.weight === '' ? '—' : prevSet.weight}${
                            prevSet.weight === ''
                              ? ''
                              : ex.isCardio
                              ? 'm'
                              : 'kg'
                          }×${prevSet.reps === '' ? 0 : prevSet.reps}${
                            prevSet.rir !== undefined && prevSet.rir !== ''
                              ? ` · RIR ${prevSet.rir}`
                              : ''
                          }`
                        : '—';
                      const liveOneRm = !ex.isCardio
                        ? calculateEstimated1RM(
                            Number(s.weight) || 0,
                            Number(s.reps) || 0
                          )
                        : 0;
                      const beatsOneRmNow =
                        liveOneRm > 0 && bestOneRm > 0 && liveOneRm > bestOneRm;

                      return (
                        <div
                          key={sIdx}
                          className={`rounded-xl border p-1 ${
                            s.done
                              ? 'bg-[#22C55E]/10 border-[#22C55E]/35'
                              : 'bg-[#030406]/60 border-transparent'
                          }`}
                        >
                          <div className="grid grid-cols-[30px_minmax(0,1fr)_minmax(56px,70px)_minmax(52px,66px)_38px] sm:grid-cols-[38px_minmax(0,1fr)_76px_76px_44px] gap-1 sm:gap-1.5 items-center">
                          <div className="text-center font-extrabold text-xs text-[#38BDF8] tabular-nums leading-tight">
                            <span>{sIdx + 1}</span>
                            {s.done && s.isPR && (
                              <span
                                title="PR superado (+15 XP por ejercicio)"
                                className="block text-[9px] font-black text-[#FACC15]"
                              >
                                🔥PR
                              </span>
                            )}
                          </div>
                          <div
                            className={`min-w-0 text-center text-[11px] sm:text-xs truncate tabular-nums ${
                              prevSet
                                ? 'text-[#F1F5F9] font-bold'
                                : 'text-[#64748B]'
                            }`}
                          >
                            {prevSetLabel}
                          </div>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            placeholder="—"
                            value={s.weight === '' ? '' : s.weight}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const val: number | '' =
                                raw === ''
                                  ? ''
                                  : Number.isNaN(parseFloat(raw))
                                  ? ''
                                  : parseFloat(raw);
                              onUpdateActiveWorkout((prevW) => {
                                const nextEx = prevW.exercises.map((exItem, i) =>
                                  i !== exIdx
                                    ? exItem
                                    : {
                                        ...exItem,
                                        sets: exItem.sets.map((setRow, j) =>
                                          j !== sIdx
                                            ? setRow
                                            : { ...setRow, weight: val }
                                        ),
                                      }
                                );
                                return { ...prevW, exercises: nextEx };
                              });
                            }}
                            className="min-h-[40px] w-full bg-[#07080B] border border-[#1B1E26] rounded-lg px-1 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                          />
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            placeholder={item.targetReps || '—'}
                            value={s.reps === '' ? '' : s.reps}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const val: number | '' =
                                raw === ''
                                  ? ''
                                  : Number.isNaN(parseFloat(raw))
                                  ? ''
                                  : parseFloat(raw);
                              onUpdateActiveWorkout((prevW) => {
                                const nextEx = prevW.exercises.map((exItem, i) =>
                                  i !== exIdx
                                    ? exItem
                                    : {
                                        ...exItem,
                                        sets: exItem.sets.map((setRow, j) =>
                                          j !== sIdx
                                            ? setRow
                                            : { ...setRow, reps: val }
                                        ),
                                      }
                                );
                                return { ...prevW, exercises: nextEx };
                              });
                            }}
                            className="min-h-[40px] w-full bg-[#07080B] border border-[#1B1E26] rounded-lg px-1 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                          />
                          <button
                            type="button"
                            aria-label={`Confirmar serie ${sIdx + 1}`}
                            onClick={() => {
                              const targetSet = item.sets[sIdx];
                              const nextDone = !targetSet.done;
                              let weightVal = targetSet.weight;
                              let repsVal = targetSet.reps;
                              let isPR = false;
                              let isOneRmPR = false;

                              if (nextDone) {
                                // Autocompletar peso anterior solo si existe registro previo; si no, dejar vacío/editable
                                if (weightVal === '') {
                                  const prevSetNumericWeight =
                                    prevSet &&
                                    prevSet.weight !== '' &&
                                    prevSet.weight !== undefined &&
                                    Number.isFinite(Number(prevSet.weight))
                                      ? Number(prevSet.weight)
                                      : null;
                                  const resolvedPrevWeight =
                                    prevSetNumericWeight !== null
                                      ? prevSetNumericWeight
                                      : lastRecordedWeight;

                                  if (resolvedPrevWeight !== null) {
                                    weightVal = resolvedPrevWeight;
                                  } else if (ex.isBodyweight) {
                                    weightVal = 0;
                                  }
                                }

                                if (repsVal === '' || Number(repsVal) <= 0) {
                                  const prevRepsNum =
                                    prevSet &&
                                    prevSet.reps !== '' &&
                                    Number(prevSet.reps) > 0
                                      ? Number(prevSet.reps)
                                      : 0;
                                  const targetParsed = parseInt(
                                    item.targetReps || '',
                                    10
                                  );
                                  repsVal =
                                    prevRepsNum > 0
                                      ? prevRepsNum
                                      : Number.isFinite(targetParsed) &&
                                        targetParsed > 0
                                      ? targetParsed
                                      : ex.isCardio
                                      ? 10
                                      : 8;
                                }

                                const numericWeight =
                                  weightVal === '' ? 0 : Number(weightVal) || 0;
                                const numericReps = Number(repsVal) || 0;
                                const score = ex.isCardio
                                  ? numericWeight
                                  : ex.isBodyweight && numericWeight === 0
                                  ? numericReps
                                  : weightVal === ''
                                  ? 0
                                  : numericWeight;

                                const beatSessionPrBonus =
                                  sessionHasPrior &&
                                  priorPrBest > 0 &&
                                  score > priorPrBest;
                                const beatStoredGlobalPr =
                                  score > globalBaseline.bestPr && score > 0;

                                const estOneRm =
                                  !ex.isCardio && numericWeight > 0
                                    ? calculateEstimated1RM(
                                        numericWeight,
                                        numericReps
                                      )
                                    : 0;
                                const prevBestOneRm = getBestOneRmForExercise(
                                  user,
                                  ex.id,
                                  ex.isCardio,
                                  ex.name
                                );
                                const beatOneRm =
                                  !ex.isCardio &&
                                  estOneRm > 0 &&
                                  estOneRm > prevBestOneRm;

                                if (beatOneRm) {
                                  const isAchievement =
                                    sessionHasPrior && prevBestOneRm > 0;
                                  isOneRmPR = isAchievement;
                                  onRecordOneRM({
                                    exId: ex.id,
                                    exerciseName: ex.name,
                                    newOneRm: estOneRm,
                                    prevOneRm: prevBestOneRm,
                                    weight: numericWeight,
                                    reps: numericReps,
                                    isAchievement,
                                  });
                                }

                                if (
                                  score > 0 &&
                                  (beatStoredGlobalPr ||
                                    score > (user.prs[ex.id] || 0))
                                ) {
                                  onRecordPR(ex.id, score);
                                }

                                const unit = ex.isCardio
                                  ? ' min'
                                  : ex.isBodyweight && numericWeight === 0
                                  ? ' reps'
                                  : ' kg';

                                if (beatSessionPrBonus) {
                                  isPR = true;
                                  const alreadyClaimedBonusInSession =
                                    item.sets.some(
                                      (row, idx) =>
                                        idx !== sIdx && row.done && row.isPR
                                    );
                                  if (!alreadyClaimedBonusInSession) {
                                    onToast(
                                      `🔥 ¡Superaste tu PR en ${ex.name} (${priorPrBest} → ${score}${unit})! +15 XP y +6 🫐 al finalizar`
                                    );
                                  } else {
                                    onToast(
                                      `🔥 ¡Nuevo récord en ${ex.name}: ${score}${unit}!`
                                    );
                                  }
                                } else if (
                                  !sessionHasPrior &&
                                  beatStoredGlobalPr
                                ) {
                                  const alreadyNotifiedFirst = item.sets.some(
                                    (row, idx) => idx !== sIdx && row.done
                                  );
                                  if (!alreadyNotifiedFirst) {
                                    onToast(
                                      `🏅 Marca inicial registrada en ${ex.name} (${score}${unit}). ¡En tu 2.ª sesión suma +15 XP al superarla!`
                                    );
                                  }
                                }
                              }

                              if (nextDone) {
                                if (restSoundEnabled) unlockRestAudio();
                                lastBeepedRestEndRef.current = null;
                              }

                              let circuitPartner: {
                                targetIdx: number;
                                targetName: string;
                                nextSetNum: number;
                              } | null = null;
                              let roundClosed = false;

                              if (nextDone && effectiveGroup) {
                                const myDoneAfter = item.sets.filter(
                                  (row, idx) => (idx === sIdx ? true : row.done)
                                ).length;
                                const totalEx = activeWorkout.exercises.length;
                                for (let step = 1; step < totalEx; step += 1) {
                                  const candIdx = (exIdx + step) % totalEx;
                                  const cand = activeWorkout.exercises[candIdx];
                                  const candGroup =
                                    cand.supersetGroup ||
                                    (activeWorkout.circuitMode && totalEx >= 2
                                      ? 'Circuito'
                                      : '');
                                  if (candGroup !== effectiveGroup) continue;
                                  const candDone = cand.sets.filter((row) => row.done).length;
                                  if (
                                    candDone < myDoneAfter &&
                                    cand.sets.some((row) => !row.done)
                                  ) {
                                    const candDef = getExerciseById(cand.exId, user);
                                    circuitPartner = {
                                      targetIdx: candIdx,
                                      targetName: candDef?.name || cand.exName || 'Siguiente',
                                      nextSetNum: candDone + 1,
                                    };
                                    break;
                                  }
                                }
                                if (!circuitPartner) {
                                  const anyPartnerInGroup = activeWorkout.exercises.some(
                                    (cand, cIdx) => {
                                      if (cIdx === exIdx) return false;
                                      const cg =
                                        cand.supersetGroup ||
                                        (activeWorkout.circuitMode && totalEx >= 2
                                          ? 'Circuito'
                                          : '');
                                      return cg === effectiveGroup;
                                    }
                                  );
                                  if (anyPartnerInGroup) {
                                    roundClosed = true;
                                  }
                                }
                              }

                              if (circuitPartner) {
                                setCircuitNextHint({
                                  fromIdx: exIdx,
                                  ...circuitPartner,
                                });
                              } else {
                                setCircuitNextHint(null);
                                if (roundClosed) {
                                  onToast(
                                    `🔁 ¡Vuelta de ${effectiveGroup} completada! Descanso iniciado.`
                                  );
                                }
                              }

                              onUpdateActiveWorkout((prevW) => {
                                const nextEx = prevW.exercises.map(
                                  (exItem, i) =>
                                    i !== exIdx
                                      ? exItem
                                      : {
                                          ...exItem,
                                          sets: exItem.sets.map((setRow, j) =>
                                            j !== sIdx
                                              ? setRow
                                              : {
                                                  ...setRow,
                                                  weight: weightVal,
                                                  reps: repsVal,
                                                  done: nextDone,
                                                  isPR,
                                                  isOneRmPR,
                                                }
                                          ),
                                        }
                                );

                                return {
                                  ...prevW,
                                  restEndAt: nextDone
                                    ? circuitPartner
                                      ? null
                                      : Date.now() +
                                        (prevW.restDuration || 90) * 1000
                                    : prevW.restEndAt,
                                  exercises: nextEx,
                                };
                              }, 'Serie confirmada');
                            }}
                            className={`min-h-[40px] w-full rounded-lg border text-sm font-black flex items-center justify-center transition-colors ${
                              s.done
                                ? 'bg-[#22C55E] border-[#22C55E] text-[#030406] shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                                : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                            }`}
                          >
                            ✓
                          </button>
                          </div>

                          {/* Ajuste rápido de peso (+-2.5 kg / +-5 kg) */}
                          {!ex.isCardio && (
                            <div className="flex items-center justify-between gap-1.5 px-1.5 pt-1.5 mt-1 border-t border-[#1B1E26]/45 flex-wrap">
                              <span className="text-[10px] font-bold text-[#8A92A2]">
                                Ajuste kg:
                              </span>
                              <div className="flex items-center gap-1 flex-wrap">
                                {[-5, -2.5, 2.5, 5].map((delta) => {
                                  const prevNumeric =
                                    prevSet &&
                                    prevSet.weight !== '' &&
                                    prevSet.weight !== undefined &&
                                    Number.isFinite(Number(prevSet.weight))
                                      ? Number(prevSet.weight)
                                      : null;
                                  const fallbackBase =
                                    prevNumeric ??
                                    lastRecordedWeight ??
                                    overloadSuggestion.suggestedWeight ??
                                    0;
                                  return (
                                    <button
                                      key={delta}
                                      type="button"
                                      aria-label={`Serie ${sIdx + 1} ${
                                        delta > 0 ? `+${delta}` : delta
                                      } kg`}
                                      onClick={() => {
                                        onUpdateActiveWorkout((prevW) => ({
                                          ...prevW,
                                          exercises: prevW.exercises.map(
                                            (exItem, i) =>
                                              i !== exIdx
                                                ? exItem
                                                : {
                                                    ...exItem,
                                                    sets: exItem.sets.map(
                                                      (setRow, j) => {
                                                        if (j !== sIdx)
                                                          return setRow;
                                                        const base =
                                                          setRow.weight !== ''
                                                            ? Number(
                                                                setRow.weight
                                                              ) || 0
                                                            : fallbackBase;
                                                        const nextVal = Math.max(
                                                          0,
                                                          Math.round(
                                                            (base + delta) * 100
                                                          ) / 100
                                                        );
                                                        return {
                                                          ...setRow,
                                                          weight: nextVal,
                                                        };
                                                      }
                                                    ),
                                                  }
                                          ),
                                        }));
                                      }}
                                      className={`min-h-[24px] px-1.5 rounded-md border text-[10px] font-black tabular-nums transition-colors ${
                                        delta > 0
                                          ? 'bg-[#0EA5E9]/10 border-[#38BDF8]/35 text-[#7DD3FC] hover:border-[#38BDF8]'
                                          : 'bg-[#101218] border-[#1B1E26] text-[#CBD5E1] hover:border-[#38BDF8]/40'
                                      }`}
                                    >
                                      {delta > 0 ? `+${delta}` : delta}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Selector rápido RIR 1-5 por serie + repetir / limpiar */}
                          <div className="flex items-center justify-between gap-2 px-1.5 pt-1.5 pb-0.5 mt-1 border-t border-[#1B1E26]/60 flex-wrap">
                            <div className="flex items-center gap-1">
                              <span
                                title="Repeticiones en reserva (1 = casi al fallo, 5 = muy sobrado)"
                                className="text-[10px] font-extrabold text-[#8A92A2] mr-0.5"
                              >
                                RIR
                              </span>
                              {[1, 2, 3, 4, 5].map((rirVal) => {
                                const selected = s.rir === rirVal;
                                const isSleepSuggested =
                                  rirVal >= sleepReadiness.suggestedRirMin &&
                                  rirVal <= sleepReadiness.suggestedRirMax;
                                return (
                                  <button
                                    key={rirVal}
                                    type="button"
                                    aria-label={`Serie ${sIdx + 1} RIR ${rirVal}`}
                                    onClick={() => {
                                      const nextRir: number | '' = selected
                                        ? ''
                                        : rirVal;
                                      onUpdateActiveWorkout((prevW) => ({
                                        ...prevW,
                                        exercises: prevW.exercises.map(
                                          (exItem, i) =>
                                            i !== exIdx
                                              ? exItem
                                              : {
                                                  ...exItem,
                                                  sets: exItem.sets.map(
                                                    (setRow, j) =>
                                                      j !== sIdx
                                                        ? setRow
                                                        : {
                                                            ...setRow,
                                                            rir: nextRir,
                                                          }
                                                  ),
                                                }
                                        ),
                                      }));
                                    }}
                                    className={`min-w-[26px] h-[24px] px-1 rounded-md border text-[11px] font-black tabular-nums transition-colors ${
                                      selected
                                        ? rirVal === 1 &&
                                          sleepReadiness.avoidRirOne
                                          ? 'bg-[#EF4444]/25 border-[#EF4444] text-[#FCA5A5]'
                                          : 'bg-[#38BDF8] border-[#38BDF8] text-[#030406]'
                                        : isSleepSuggested
                                        ? 'bg-[#101218] border-[#38BDF8]/40 text-[#E2E8F0] hover:border-[#38BDF8]'
                                        : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                                    }`}
                                  >
                                    {rirVal}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                            {(() => {
                              const prevInSession =
                                sIdx > 0 ? item.sets[sIdx - 1] : null;
                              const canRepeatPrevInRow = Boolean(
                                !s.done &&
                                  prevInSession &&
                                  (prevInSession.weight !== '' ||
                                    prevInSession.reps !== '')
                              );
                              if (canRepeatPrevInRow && prevInSession) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateActiveWorkout((prevW) => ({
                                        ...prevW,
                                        exercises: prevW.exercises.map(
                                          (exItem, i) =>
                                            i !== exIdx
                                              ? exItem
                                              : {
                                                  ...exItem,
                                                  sets: exItem.sets.map(
                                                    (setRow, j) =>
                                                      j !== sIdx
                                                        ? setRow
                                                        : {
                                                            ...setRow,
                                                            weight:
                                                              prevInSession.weight,
                                                            reps: prevInSession.reps,
                                                          }
                                                  ),
                                                }
                                        ),
                                      }));
                                    }}
                                    title="Copiar peso y reps de la serie anterior"
                                    className="min-h-[24px] px-2 rounded-md bg-[#0EA5E9]/15 border border-[#38BDF8]/45 hover:border-[#38BDF8] text-[10px] font-extrabold text-[#38BDF8] inline-flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <Copy className="w-3 h-3 shrink-0" />
                                    <span>Repetir serie anterior</span>
                                  </button>
                                );
                              }
                              if (sleepReadiness.avoidRirOne && s.rir === 1) {
                                return (
                                  <span className="text-[10px] font-bold text-[#FCA5A5]">
                                    Poco sueño: prefiere RIR {sleepReadiness.targetRirLabel}
                                  </span>
                                );
                              }
                              if (s.rir !== undefined && s.rir !== '') {
                                return (
                                  <span className="text-[10px] font-bold text-[#38BDF8] tabular-nums">
                                    RIR {s.rir}
                                  </span>
                                );
                              }
                              return (
                                <span className="text-[10px] text-[#64748B]">
                                  Sug.: {sleepReadiness.targetRirLabel}
                                </span>
                              );
                            })()}
                            {(s.weight !== '' ||
                              s.reps !== '' ||
                              (s.rir !== undefined && s.rir !== '') ||
                              s.done) && (
                              <button
                                type="button"
                                aria-label={`Limpiar serie ${sIdx + 1}`}
                                title="Limpiar o reiniciar esta serie"
                                onClick={() => {
                                  onUpdateActiveWorkout((prevW) => ({
                                    ...prevW,
                                    exercises: prevW.exercises.map((exItem, i) =>
                                      i !== exIdx
                                        ? exItem
                                        : {
                                            ...exItem,
                                            sets: exItem.sets.map((setRow, j) =>
                                              j !== sIdx
                                                ? setRow
                                                : {
                                                    weight: '',
                                                    reps: '',
                                                    rir: '',
                                                    done: false,
                                                    isPR: false,
                                                    isOneRmPR: false,
                                                  }
                                            ),
                                          }
                                    ),
                                  }));
                                }}
                                className="min-h-[24px] px-1.5 rounded-md bg-[#101218] border border-[#1B1E26] hover:border-[#EF4444]/50 text-[10px] font-bold text-[#94A3B8] hover:text-[#FCA5A5] inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <RotateCcw className="w-3 h-3 shrink-0" />
                                <span className="hidden sm:inline">Limpiar</span>
                              </button>
                            )}
                            </div>
                          </div>

                          {!cleanWorkoutMode && !ex.isCardio && liveOneRm > 0 && (
                            <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-0.5 mt-1 border-t border-[#1B1E26]/60 text-[11px] tabular-nums">
                              <span className="text-[#8A92A2]">
                                1RM est.:{' '}
                                <strong
                                  className={
                                    beatsOneRmNow || (s.done && s.isOneRmPR)
                                      ? 'text-[#FACC15]'
                                      : 'text-[#F1F5F9]'
                                  }
                                >
                                  {liveOneRm} kg
                                </strong>
                              </span>
                              {s.done && s.isOneRmPR ? (
                                <span className="font-black text-[#FACC15]">
                                  🏅 ¡Logro 1RM!
                                </span>
                              ) : bestOneRm > 0 ? (
                                <span
                                  className={
                                    beatsOneRmNow
                                      ? 'font-bold text-[#22C55E]'
                                      : 'text-[#8A92A2]'
                                  }
                                >
                                  {beatsOneRmNow
                                    ? `▲ +${
                                        Math.round((liveOneRm - bestOneRm) * 10) /
                                        10
                                      } kg sobre récord`
                                    : `Récord 1RM: ${bestOneRm} kg`}
                                </span>
                              ) : (
                                <span className="text-[#38BDF8] font-semibold">
                                  1RM base
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateActiveWorkout((prevW) => {
                          const nextEx = prevW.exercises.map((exItem, i) => {
                            if (i !== exIdx) return exItem;
                            return {
                              ...exItem,
                              sets: [
                                ...exItem.sets,
                                {
                                  weight: '' as const,
                                  reps: '' as const,
                                  rir: '' as const,
                                  done: false,
                                  isPR: false,
                                },
                              ],
                            };
                          });
                          return { ...prevW, exercises: nextEx };
                        })
                      }
                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] hover:border-[#38BDF8] whitespace-nowrap"
                    >
                      + Añadir Serie
                    </button>
                    {lastFilledSet && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActiveWorkout((prevW) => {
                            const nextEx = prevW.exercises.map((exItem, i) => {
                              if (i !== exIdx) return exItem;
                              return {
                                ...exItem,
                                sets: [
                                  ...exItem.sets,
                                  {
                                    weight: lastFilledSet.weight,
                                    reps: lastFilledSet.reps,
                                    rir: '' as const,
                                    done: false,
                                    isPR: false,
                                  },
                                ],
                              };
                            });
                            return { ...prevW, exercises: nextEx };
                          })
                        }
                        title={`Agregar una nueva serie con ${lastFilledSet.weight || 0}×${lastFilledSet.reps || 0}`}
                        className="min-h-[38px] px-3 rounded-lg bg-[#0EA5E9]/15 border border-[#38BDF8]/45 hover:border-[#38BDF8] text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Repetir serie anterior</span>
                      </button>
                    )}
                    {item.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActiveWorkout((prevW) => {
                            const nextEx = prevW.exercises.map((exItem, i) =>
                              i !== exIdx || exItem.sets.length <= 1
                                ? exItem
                                : {
                                    ...exItem,
                                    sets: exItem.sets.slice(0, -1),
                                  }
                            );
                            return { ...prevW, exercises: nextEx };
                          })
                        }
                        className="min-h-[38px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#8A92A2] hover:text-[#F1F5F9]"
                      >
                        - Quitar
                      </button>
                    )}
                    {circuitNextHint && circuitNextHint.fromIdx === exIdx && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetIdx = circuitNextHint.targetIdx;
                          setActiveSelectedIdx(targetIdx);
                          setCircuitNextHint(null);
                          const cardEl = document.getElementById(
                            `workout-ex-card-${targetIdx}`
                          );
                          if (cardEl) {
                            cardEl.scrollIntoView({
                              behavior: 'smooth',
                              block: 'center',
                            });
                          }
                        }}
                        className="w-full min-h-[40px] px-3 rounded-lg bg-[#A855F7]/20 border border-[#C084FC]/60 text-xs font-black text-[#F3E8FF] inline-flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          🔁 Siguiente en circuito: {circuitNextHint.targetName} (Serie{' '}
                          {circuitNextHint.nextSetNum})
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => openSelector('active')}
          className="min-h-[48px] w-full rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#0369A1] text-[#030406] text-sm font-bold shadow-[0_0_16px_rgba(56,189,248,0.28)]"
        >
          + Añadir Ejercicio al Entrenamiento
        </button>

        {/* Finish Workout Modal: editable duration + autofill pending sets with previous session weight */}
        <Modal
          open={finishModalOpen}
          title="Finalizar Entrenamiento"
          onClose={() => setFinishModalOpen(false)}
          maxWidthClass="max-w-md"
        >
          {(() => {
            const parsedMins = Math.max(
              0,
              Math.min(600, Math.floor(Number(finishMinutesInput) || 0))
            );
            const parsedSecs = Math.max(
              0,
              Math.min(59, Math.floor(Number(finishSecondsInput) || 0))
            );
            const editedTotalMs = Math.max(
              1000,
              (parsedMins * 60 + parsedSecs) * 1000
            );

            let totalPendingSets = 0;
            let pendingExercisesCount = 0;
            let fillableSetsCount = 0;
            const previewAutofill: string[] = [];

            activeWorkout.exercises.forEach((exItem) => {
              const exDef = getExerciseById(exItem.exId, user);
              if (!exDef) return;
              const prevHist = getLastExerciseSetsHistory(
                user,
                exItem.exId,
                exDef.name
              );
              const lastWeight = getLastRecordedWeightFromHistory(prevHist);
              const pendingInEx = exItem.sets.filter((row) => !row.done);
              if (pendingInEx.length === 0) return;

              pendingExercisesCount += 1;
              totalPendingSets += pendingInEx.length;

              let exFillable = 0;
              exItem.sets.forEach((setRow, sIdx) => {
                if (setRow.done) return;
                const prevSet =
                  prevHist?.sets[sIdx] ||
                  (prevHist && prevHist.sets.length > 0
                    ? prevHist.sets[prevHist.sets.length - 1]
                    : null);
                const prevSetNumericWeight =
                  prevSet &&
                  prevSet.weight !== '' &&
                  prevSet.weight !== undefined &&
                  Number.isFinite(Number(prevSet.weight))
                    ? Number(prevSet.weight)
                    : null;
                const hasOwnWeight =
                  setRow.weight !== '' && Number.isFinite(Number(setRow.weight));
                const resolvedWeight = hasOwnWeight
                  ? Number(setRow.weight)
                  : prevSetNumericWeight !== null
                  ? prevSetNumericWeight
                  : lastWeight !== null
                  ? lastWeight
                  : exDef.isBodyweight && prevHist !== null
                  ? 0
                  : null;
                if (resolvedWeight !== null) {
                  exFillable += 1;
                  fillableSetsCount += 1;
                }
              });

              if (exFillable > 0 && previewAutofill.length < 3) {
                const wText =
                  lastWeight !== null
                    ? `${lastWeight}${exDef.isCardio ? ' min' : ' kg'}`
                    : 'peso corporal';
                previewAutofill.push(`${exDef.name} (${wText})`);
              }
            });

            const handleAutofillPending = () => {
              let filledCount = 0;
              onUpdateActiveWorkout((prevW) => ({
                ...prevW,
                exercises: prevW.exercises.map((exItem) => {
                  const exDef = getExerciseById(exItem.exId, user);
                  if (!exDef) return exItem;
                  const prevHist = getLastExerciseSetsHistory(
                    user,
                    exItem.exId,
                    exDef.name
                  );
                  const lastWeight = getLastRecordedWeightFromHistory(prevHist);

                  return {
                    ...exItem,
                    sets: exItem.sets.map((setRow, sIdx) => {
                      if (setRow.done) return setRow;
                      const prevSet =
                        prevHist?.sets[sIdx] ||
                        (prevHist && prevHist.sets.length > 0
                          ? prevHist.sets[prevHist.sets.length - 1]
                          : null);
                      const prevSetNumericWeight =
                        prevSet &&
                        prevSet.weight !== '' &&
                        prevSet.weight !== undefined &&
                        Number.isFinite(Number(prevSet.weight))
                          ? Number(prevSet.weight)
                          : null;

                      let nextWeight = setRow.weight;
                      if (nextWeight === '') {
                        if (prevSetNumericWeight !== null) {
                          nextWeight = prevSetNumericWeight;
                        } else if (lastWeight !== null) {
                          nextWeight = lastWeight;
                        } else if (exDef.isBodyweight && prevHist !== null) {
                          nextWeight = 0;
                        }
                      }

                      if (nextWeight === '') {
                        return setRow;
                      }

                      let nextReps = setRow.reps;
                      if (nextReps === '' || Number(nextReps) <= 0) {
                        const prevRepsNum =
                          prevSet &&
                          prevSet.reps !== '' &&
                          Number(prevSet.reps) > 0
                            ? Number(prevSet.reps)
                            : 0;
                        const targetParsed = parseInt(
                          exItem.targetReps || '',
                          10
                        );
                        nextReps =
                          prevRepsNum > 0
                            ? prevRepsNum
                            : Number.isFinite(targetParsed) && targetParsed > 0
                            ? targetParsed
                            : exDef.isCardio
                            ? 10
                            : 8;
                      }

                      filledCount += 1;
                      return {
                        ...setRow,
                        weight: nextWeight,
                        reps: nextReps,
                        done: true,
                      };
                    }),
                  };
                }),
              }));

              if (filledCount > 0) {
                onToast(
                  `⚡ ${filledCount} serie(s) pendientes autocompletadas con tu sesión previa.`
                );
              }
            };

            return (
              <div className="flex flex-col gap-3.5">
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#8A92A2] font-semibold">
                    Series confirmadas
                  </span>
                  <span className="font-black text-[#F1F5F9] tabular-nums">
                    {doneSets} / {totalSets}
                  </span>
                </div>

                {/* Editable Total Time */}
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#F1F5F9] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                      Tiempo total de la rutina
                    </span>
                    <span className="text-xs font-black text-[#FACC15] tabular-nums">
                      {formatDuration(editedTotalMs)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#8A92A2] mb-1">
                        Minutos
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        inputMode="numeric"
                        value={finishMinutesInput}
                        onChange={(e) => setFinishMinutesInput(e.target.value)}
                        className="w-full min-h-[42px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-3 text-center text-sm font-black text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#8A92A2] mb-1">
                        Segundos
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        inputMode="numeric"
                        value={finishSecondsInput}
                        onChange={(e) => setFinishSecondsInput(e.target.value)}
                        className="w-full min-h-[42px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-3 text-center text-sm font-black text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[-5, -1, 1, 5].map((deltaMin) => (
                      <button
                        key={deltaMin}
                        type="button"
                        onClick={() => {
                          const totalSec = Math.max(
                            60,
                            parsedMins * 60 + parsedSecs + deltaMin * 60
                          );
                          setFinishMinutesInput(
                            String(Math.floor(totalSec / 60))
                          );
                          setFinishSecondsInput(String(totalSec % 60));
                        }}
                        className="flex-1 min-h-[32px] rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[11px] font-bold text-[#CBD5E1] tabular-nums"
                      >
                        {deltaMin > 0 ? `+${deltaMin}m` : `${deltaMin}m`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pending Sets Detection & Optional Autofill from Previous Session */}
                {totalPendingSets > 0 && (
                  <div className="rounded-xl bg-[#07080B] border border-[#F59E0B]/45 p-3.5 flex flex-col gap-2">
                    <div className="text-xs font-extrabold text-[#FBBF24]">
                      Quedan {totalPendingSets}{' '}
                      {totalPendingSets === 1 ? 'serie' : 'series'} sin marcar
                      con ✓ ({pendingExercisesCount}{' '}
                      {pendingExercisesCount === 1
                        ? 'ejercicio'
                        : 'ejercicios'}
                      )
                    </div>
                    {fillableSetsCount > 0 ? (
                      <>
                        <p className="text-[11px] text-[#94A3B8] leading-snug">
                          ¿Deseas autocompletar{' '}
                          <strong className="text-[#F1F5F9]">
                            {fillableSetsCount}{' '}
                            {fillableSetsCount === 1 ? 'serie' : 'series'}
                          </strong>{' '}
                          usando el peso de la sesión previa?
                          {previewAutofill.length > 0
                            ? ` (${previewAutofill.join(' · ')})`
                            : ''}
                        </p>
                        {totalPendingSets > fillableSetsCount && (
                          <p className="text-[11px] text-[#8A92A2]">
                            Las otras {totalPendingSets - fillableSetsCount}{' '}
                            serie(s) no tienen sesión previa registrada.
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={handleAutofillPending}
                          className="min-h-[40px] w-full px-3 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/55 hover:border-[#38BDF8] text-xs font-black text-[#38BDF8]"
                        >
                          ⚡ Autocompletar {fillableSetsCount} con sesión previa
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-[#94A3B8] leading-snug">
                        Estos ejercicios no tienen peso previo guardado; puedes volver para marcarlos o finalizar solo con las series confirmadas.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFinishModalOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onFinishActiveWorkout({
                        customDurationMs: editedTotalMs,
                      });
                      if (res) {
                        setFinishModalOpen(false);
                        setSummaryInfo(res);
                      }
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-black shadow-[0_0_14px_rgba(29,78,216,0.26)]"
                  >
                    🏁 Confirmar y Finalizar
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>

        {/* Confirm Cancel Modal */}
        <Modal
          open={confirmCancelOpen}
          title="Descartar Entrenamiento"
          onClose={() => setConfirmCancelOpen(false)}
        >
          <p className="text-sm text-[#8A92A2]">
            ¿Seguro que deseas descartar este entrenamiento en curso? Las series confirmadas de esta sesión no sumarán XP.
          </p>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
            >
              Seguir entrenando
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmCancelOpen(false);
                onCancelActiveWorkout();
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
            >
              Descartar
            </button>
          </div>
        </Modal>

        {/* Compact Floating Rest Timer Bar (only when main timer scrolls out of view) */}
        {showFloatingRestBar && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-[72px] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-lg rounded-2xl bg-[#0A0B0F]/95 backdrop-blur-md border border-[#38BDF8]/60 shadow-[0_8px_28px_rgba(0,0,0,0.72)] overflow-hidden"
          >
            <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  restHeaderRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }}
                aria-label="Ir al temporizador principal"
                className="min-w-0 flex items-center gap-1.5 sm:gap-2 text-left py-0.5 pr-1 rounded-lg hover:bg-[#101218]/60 transition-colors shrink"
              >
                <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center shrink-0">
                  <Timer className="w-3.5 h-3.5 text-[#38BDF8] animate-pulse" />
                </span>
                <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 leading-none">
                  <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8A92A2] whitespace-nowrap">
                    Descanso
                  </span>
                  <span className="text-sm sm:text-base font-black text-[#38BDF8] tabular-nums font-[family-name:var(--font-mono)] whitespace-nowrap">
                    {restRemaining}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => extendRestSeconds(15)}
                  aria-label="Sumar 15 segundos al descanso"
                  className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#38BDF8]/35 text-[11px] font-black text-[#F1F5F9] hover:border-[#38BDF8] active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  +15
                </button>
                <button
                  type="button"
                  onClick={() => extendRestSeconds(30)}
                  aria-label="Sumar 30 segundos al descanso"
                  className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#38BDF8]/35 text-[11px] font-black text-[#F1F5F9] hover:border-[#38BDF8] active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  +30
                </button>
                <button
                  type="button"
                  onClick={() => {
                    restHeaderRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }}
                  aria-label="Subir al temporizador principal"
                  className="min-h-[32px] px-1.5 sm:px-2 rounded-lg bg-[#101218]/80 border border-[#1B1E26] inline-flex items-center gap-0.5 text-[10px] font-bold text-[#94A3B8] hover:text-[#F1F5F9] shrink-0 whitespace-nowrap"
                >
                  <ArrowUp className="w-3 h-3 text-[#38BDF8] shrink-0" />
                  <span>Subir</span>
                </button>
                <button
                  type="button"
                  aria-label={
                    restSoundEnabled
                      ? 'Silenciar aviso de descanso'
                      : 'Activar sonido de descanso'
                  }
                  onClick={toggleRestSound}
                  className={`min-h-[32px] min-w-[32px] px-1.5 rounded-lg border inline-flex items-center justify-center transition-colors ${
                    restSoundEnabled
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]'
                      : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                  }`}
                >
                  {restSoundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Cancelar descanso"
                  onClick={() =>
                    onUpdateActiveWorkout((prev) => ({
                      ...prev,
                      restEndAt: null,
                    }))
                  }
                  className="min-h-[32px] min-w-[32px] px-1.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5] inline-flex items-center justify-center"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="h-[2px] w-full bg-[#101218]">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#FACC15] transition-all duration-300"
                style={{ width: `${restPct}%` }}
              />
            </div>
          </div>
        )}

        {renderSharedModals()}
      </div>
    );
  }

  function renderSharedModals() {
    return (
      <>
        {/* Exercise Selector / Catalog Modal */}
        <Modal
          open={selectorMode !== null}
          title={
            selectorMode === 'catalog'
              ? `Catálogo (${filteredExercises.length} ejercicios)`
              : selectorMode === 'replace'
              ? `Reemplazar Ejercicio (${filteredExercises.length})`
              : `Añadir Ejercicio (${filteredExercises.length})`
          }
          onClose={() => {
            setReplaceTargetIdx(null);
            setSelectorMode(null);
          }}
        >
          <div className="flex gap-2">
            <input
              value={exSearch}
              onChange={(e) => setExSearch(e.target.value)}
              placeholder="Buscar: smith, press, prensa, polea, dominadas..."
              className="flex-1 min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={() => setCustomExOpen(true)}
              className="min-h-[44px] px-3.5 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-bold whitespace-nowrap shrink-0"
            >
              + Crear
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {LOCATION_FILTERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setExFilterType(t)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    exFilterType === t
                      ? 'bg-[#38BDF8]/18 text-[#38BDF8] border-[#38BDF8]'
                      : 'bg-[#101218] text-[#8A92A2] border-[#1B1E26]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {MUSCLE_FILTERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExFilterMuscle(m)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    exFilterMuscle === m
                      ? 'bg-[#FACC15]/18 text-[#FACC15] border-[#FACC15]'
                      : 'bg-[#101218] text-[#8A92A2] border-[#1B1E26]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 max-h-[48vh] overflow-y-auto pr-1">
            {filteredExercises.length === 0 ? (
              <p className="text-sm text-[#8A92A2] text-center py-6">
                No se encontraron ejercicios. Usa "+ Crear" para añadir uno personalizado.
              </p>
            ) : (
              filteredExercises.map((ex) => {
                const modeShort =
                  ex.type === 'Máquinas Gym'
                    ? 'Gym Máq.'
                    : ex.type === 'Pesos Libres'
                    ? 'Gym Libre'
                    : ex.type;
                return (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F1F5F9] leading-snug">
                        {ex.name}
                      </div>
                      <div className="text-xs text-[#8A92A2] mt-0.5">
                        <span className="text-[#38BDF8] font-semibold">
                          {ex.muscle}
                        </span>{' '}
                        · {modeShort} · {ex.subTag}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Ver animación de cómo se hace ${ex.name}`}
                        title="Ver animación de cómo se hace el ejercicio"
                        onClick={() => setTutorialExId(ex.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#38BDF8]/12 border border-[#38BDF8]/40 text-[#38BDF8] hover:border-[#38BDF8]"
                      >
                        <PlayCircle className="w-4 h-4" />
                      </button>
                      {selectorMode !== 'catalog' && (
                        <button
                          type="button"
                          aria-label={`Seleccionar ${ex.name}`}
                          onClick={() => handlePickExercise(ex)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] font-black"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Modal>

        {/* Custom Exercise Modal */}
        <Modal
          open={customExOpen}
          title="Crear Ejercicio Personalizado"
          onClose={() => setCustomExOpen(false)}
        >
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Nombre del ejercicio o máquina
              </label>
              <input
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Ej: Prensa unilateral Matrix"
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                  Grupo muscular
                </label>
                <select
                  value={custMuscle}
                  onChange={(e) =>
                    setCustMuscle(e.target.value as ExerciseMuscle)
                  }
                  className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
                >
                  {MUSCLE_FILTERS.filter((m) => m !== 'Todos').map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                  Lugar / Tipo
                </label>
                <select
                  value={custType}
                  onChange={(e) =>
                    setCustType(e.target.value as ExerciseLocationType)
                  }
                  className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
                >
                  {LOCATION_FILTERS.filter((t) => t !== 'Todos').map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#F1F5F9] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={custBw}
                onChange={(e) => setCustBw(e.target.checked)}
                className="w-4 h-4 accent-[#FACC15]"
              />
              Peso corporal / Calistenia (acepta 0 kg o lastre)
            </label>

            <label className="flex items-center gap-2.5 text-sm text-[#F1F5F9] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={custCardio}
                onChange={(e) => setCustCardio(e.target.checked)}
                className="w-4 h-4 accent-[#38BDF8]"
              />
              Es ejercicio de Cardio (Minutos / Distancia)
            </label>

            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Notas / Técnica rápida (opcional)
              </label>
              <textarea
                rows={2}
                value={custCues}
                onChange={(e) => setCustCues(e.target.value)}
                placeholder="Ej: Ajustar asiento en nivel 4, pausa abajo..."
                className="w-full bg-[#07080B] border border-[#1B1E26] rounded-xl p-3 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveCustom}
              className="min-h-[46px] w-full rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-sm font-bold"
            >
              Guardar Ejercicio
            </button>
          </div>
        </Modal>

        {/* Tutorial Modal */}
        <Modal
          open={Boolean(tutorialEx)}
          title={tutorialEx ? `Cómo se hace: ${tutorialEx.name}` : ''}
          onClose={() => setTutorialExId(null)}
        >
          {tutorialEx && (
            <>
              <ExerciseSvg
                muscle={tutorialEx.muscle}
                exercise={tutorialEx}
              />
              <div className="text-xs text-[#8A92A2] tabular-nums">
                <span className="text-[#38BDF8] font-bold">
                  {tutorialEx.muscle}
                </span>{' '}
                · {tutorialEx.type} · {tutorialEx.subTag}
                {(user.prs[tutorialEx.id] || 0) > 0 && (
                  <span className="text-[#FACC15] font-bold">
                    {' '}
                    · 🏆 Tu PR: {user.prs[tutorialEx.id]}
                    {tutorialEx.isCardio ? ' min' : ' kg'}
                  </span>
                )}
              </div>
              <div className="bg-[#07080B] border border-[#1B1E26] rounded-xl p-3.5">
                <div className="text-xs font-bold text-[#FACC15]">
                  ⚡ Claves de Ejecución
                </div>
                <p className="text-sm text-[#F1F5F9] mt-1.5 leading-relaxed">
                  {tutorialEx.cues}
                </p>
              </div>
              <div className="bg-[#07080B] border border-[#1B1E26] rounded-xl p-3.5">
                <div className="text-xs font-bold text-[#38BDF8]">
                  💨 Respiración y Control
                </div>
                <p className="text-xs text-[#8A92A2] mt-1.5 leading-relaxed">
                  Inhala al preparar o bajar el peso (fase excéntrica 2 seg). Exhala con fuerza al empujar o jalar manteniendo el core compacto.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTutorialExId(null)}
                className="min-h-[44px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-sm font-bold text-[#F1F5F9]"
              >
                Cerrar
              </button>
            </>
          )}
        </Modal>

        {/* Workout Summary Modal */}
        <Modal
          open={summaryInfo !== null}
          title="🏁 ¡Entrenamiento Completado!"
          onClose={() => setSummaryInfo(null)}
        >
          {summaryInfo && (() => {
            const afterLv = getLevelInfo(user.xp);
            const afterStage = getActiveCharacterStage(user);
            const accent = summaryInfo.auraColor || '#FACC15';
            const streakGrew = summaryInfo.streakCount > summaryInfo.prevStreakCount;
            const sparks = [
              { sx: '-46px', sy: '-32px' },
              { sx: '46px', sy: '-34px' },
              { sx: '-56px', sy: '8px' },
              { sx: '56px', sy: '10px' },
              { sx: '-28px', sy: '38px' },
              { sx: '30px', sy: '36px' },
            ];
            return (
              <div className="flex flex-col gap-3.5">
                <div
                  className="relative overflow-hidden rounded-2xl border p-5 text-center bg-[#07080B]"
                  style={{ borderColor: `${accent}88` }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 streak-burst-flash"
                    style={{
                      background: `radial-gradient(circle at 50% 28%, ${accent}44, transparent 70%)`,
                    }}
                  />

                  <div className="relative z-10 flex flex-col items-center">
                    <div className="relative inline-flex items-center justify-center">
                      {sparks.map((sp, i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className="streak-spark pointer-events-none absolute w-2 h-2 rounded-full"
                          style={
                            {
                              backgroundColor: accent,
                              '--sx': sp.sx,
                              '--sy': sp.sy,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                      <CharacterAvatar
                        charId={user.charId}
                        stageName={afterStage.stageName}
                        level={afterStage.effectiveLevel}
                        size="lg"
                        className="mx-auto"
                      />
                    </div>

                    {/* 1.8s CSS Animated Streak Badge */}
                    <div
                      className="streak-counter-pop mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border bg-[#0A0B0F]/95"
                      style={{
                        borderColor: `${accent}AA`,
                        boxShadow: `0 0 18px ${accent}33`,
                      }}
                    >
                      <Flame
                        className="w-4 h-4 streak-icon-pulse shrink-0"
                        style={{ color: accent }}
                      />
                      <span className="text-xs sm:text-sm font-black text-[#F1F5F9] tabular-nums">
                        Racha diaria:{' '}
                        <span style={{ color: accent }}>
                          {summaryInfo.streakCount}{' '}
                          {summaryInfo.streakCount === 1 ? 'día' : 'días'}
                        </span>
                        {streakGrew && summaryInfo.prevStreakCount > 0 && (
                          <span className="text-[#22C55E] ml-1.5">
                            ({summaryInfo.prevStreakCount} → {summaryInfo.streakCount})
                          </span>
                        )}
                      </span>
                    </div>
                    {summaryInfo.pausedSundayToday && (
                      <div className="text-[11px] font-bold text-[#38BDF8] mt-1">
                        🛡️ Pausa de domingo conservada
                      </div>
                    )}

                    <div className="text-2xl font-black text-[#FACC15] mt-3 tabular-nums">
                      +{summaryInfo.earnedXp} XP Total
                    </div>
                    {(summaryInfo.earnedCoins || 0) > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-black text-amber-300 tabular-nums">
                        🪙 +{summaryInfo.earnedCoins} monedas ganadas
                      </div>
                    )}
                    {summaryInfo.furyActivated && (
                      <div className="mt-2 w-full rounded-xl border border-rose-500/55 bg-gradient-to-r from-[#22090D] to-[#120A10] px-3 py-2 text-xs font-extrabold text-rose-200">
                        🔥 ¡Modo Furia Activado por 6 horas! (+
                        {summaryInfo.furyAtkBonusPct || FURY_MODE_ATK_BONUS_PCT}% ATK en
                        Historia, Torre y Salas)
                      </div>
                    )}
                    {summaryInfo.salasBoostGranted && (
                      <div className="mt-2 w-full rounded-xl border border-[#FACC15]/50 bg-[#161306] px-3 py-2 text-xs font-extrabold text-[#FACC15]">
                        ⚡ ¡Impulso inicial listo para Salas! (+25 HP, +12% daño y +1 🛡️ Escudo · Cargas:{' '}
                        {summaryInfo.totalSalasBoostCharges || 1})
                      </div>
                    )}
                    <div className="text-xs text-[#8A92A2] mt-1 tabular-nums">
                      {summaryInfo.durationMs
                        ? `⏱️ ${formatDuration(summaryInfo.durationMs)} · `
                        : ''}
                      {summaryInfo.completedSets} series ·{' '}
                      {summaryInfo.totalVolume.toLocaleString('es-ES')} kg levantados
                      {(summaryInfo.oneRmRecordCount || 0) > 0 &&
                        ` · ${summaryInfo.oneRmRecordCount} nuevo(s) 1RM`}
                    </div>

                    {/* XP Breakdown */}
                    <div className="w-full grid grid-cols-2 gap-2 mt-3.5 text-left">
                      <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3 py-2">
                        <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                          XP por Volumen
                        </div>
                        <div className="text-sm font-black text-[#38BDF8] tabular-nums mt-0.5">
                          +{summaryInfo.baseVolumeXp} XP
                        </div>
                        <div className="text-[10px] text-[#8A92A2] tabular-nums">
                          {summaryInfo.totalVolume.toLocaleString('es-ES')} kg ÷ 20
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3 py-2">
                        <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                          Bono PRs (2.ª sesión+)
                        </div>
                        <div className="text-sm font-black text-[#FACC15] tabular-nums mt-0.5">
                          +{summaryInfo.prBonusXp} XP
                          {(summaryInfo.prBonusSecondary || 0) > 0 && (
                            <span className="ml-1.5 text-teal-300">
                              · {SECONDARY_CURRENCY_ICON} +{summaryInfo.prBonusSecondary}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#8A92A2] tabular-nums">
                          {summaryInfo.surpassedExerciseCount > 0
                            ? `${summaryInfo.surpassedExerciseCount} ej. × (+15 XP, +6 ${SECONDARY_CURRENCY_ICON})`
                            : 'Sin PR previo superado'}
                        </div>
                      </div>
                    </div>

                    {/* Level & Next Evolution Progress */}
                    <div className="w-full mt-3 rounded-xl bg-[#0A0B0F] border border-[#1B1E26] p-3 text-left">
                      <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                        <span className="text-[#FACC15]">Nivel {afterLv.level}</span>
                        <span className="text-[#8A92A2]">
                          {afterLv.currentXp} / {afterLv.neededXp} XP ({afterLv.pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden my-1.5">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${afterLv.pct}%`,
                            background: `linear-gradient(90deg, #38BDF8, ${accent})`,
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-[#8A92A2] tabular-nums">
                        {afterStage.nextStage ? (
                          <>
                            Próxima evolución:{' '}
                            <strong className="text-[#38BDF8]">
                              {afterStage.nextStage.phase}
                            </strong>{' '}
                            (Nv.{afterStage.nextStage.levelReq})
                          </>
                        ) : (
                          <>👑 Transformación máxima desbloqueada: {afterStage.stageName}</>
                        )}
                      </div>
                    </div>

                    {summaryInfo.newLevel > summaryInfo.prevLevel && (
                      <div className="w-full mt-2.5 px-3.5 py-2 rounded-xl bg-[#38BDF8]/12 border border-[#38BDF8]/50 text-xs font-extrabold text-[#38BDF8] tabular-nums">
                        ⬆️ ¡Subiste de Nivel! ({summaryInfo.prevLevel} →{' '}
                        {summaryInfo.newLevel})
                      </div>
                    )}
                    {summaryInfo.evolved && (
                      <div className="w-full mt-2.5 p-2.5 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]">
                        <div className="text-[11px] font-bold text-[#FACC15]">
                          ⚡ ¡Evolución Desbloqueada!
                        </div>
                        <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
                          {summaryInfo.stageName}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {(() => {
                  const feedback = summaryInfo.completionFeedback || {
                    focusTag: 'Entrenamiento completado',
                    summaryLine: `Cerraste ${summaryInfo.completedSets} series efectivas (${summaryInfo.totalVolume.toLocaleString('es-ES')} kg totales).`,
                    practicalTip:
                      'Hidrátate, descansa 48 h el grupo muscular principal y busca sostener la técnica limpia en la próxima tanda.',
                  };
                  return (
                    <div className="rounded-2xl border border-[#38BDF8]/40 bg-gradient-to-br from-[#0B111C] to-[#07090F] p-3.5 text-left space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#38BDF8]">
                          <Lightbulb className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                          Devolución del entreno
                        </span>
                        <span className="text-[10px] font-bold text-[#94A3B8] px-2 py-0.5 rounded-md bg-[#101218] border border-[#1B1E26]">
                          {feedback.focusTag}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#F1F5F9] leading-snug">
                        {feedback.summaryLine}
                      </p>
                      <p className="text-[11.5px] text-[#CBD5E1] leading-snug pt-1 border-t border-[#1B1E26]/80">
                        <strong className="text-[#FACC15]">Consejo:</strong>{' '}
                        {feedback.practicalTip}
                      </p>
                    </div>
                  );
                })()}

                {(summaryInfo.bodegaChestGranted || summaryInfo.bodegaStreakChestGranted) && (
                  <div className="space-y-2">
                    {summaryInfo.bodegaChestGranted && (() => {
                      const meta = BODEGA_CHEST_META[summaryInfo.bodegaChestGranted.kind];
                      return (
                        <div
                          className="rounded-xl border bg-[#07080B] px-3 py-2.5 flex items-center gap-2.5"
                          style={{ borderColor: `${meta.accentColor}77` }}
                        >
                          <span className="text-2xl shrink-0">{meta.badgeIcon}</span>
                          <div className="min-w-0 flex-1 text-left">
                            <div className="text-xs font-black text-amber-300">
                              {meta.name} guardado en Bodega
                            </div>
                            <div className="text-[11px] text-slate-300 truncate">
                              {summaryInfo.bodegaChestGranted.origin}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    {summaryInfo.bodegaStreakChestGranted && (() => {
                      const meta = BODEGA_CHEST_META[summaryInfo.bodegaStreakChestGranted.kind];
                      return (
                        <div
                          className="rounded-xl border bg-[#07080B] px-3 py-2.5 flex items-center gap-2.5"
                          style={{ borderColor: `${meta.accentColor}77` }}
                        >
                          <span className="text-2xl shrink-0">{meta.badgeIcon}</span>
                          <div className="min-w-0 flex-1 text-left">
                            <div className="text-xs font-black text-emerald-300">
                              🎁 ¡{summaryInfo.streakCount} días seguidos! {meta.name} en Bodega
                            </div>
                            <div className="text-[11px] text-slate-300 truncate">
                              {summaryInfo.bodegaStreakChestGranted.origin}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    {onOpenBodega && (
                      <button
                        type="button"
                        onClick={() => {
                          setSummaryInfo(null);
                          onOpenBodega();
                        }}
                        className="min-h-[44px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <PackageOpen className="w-4 h-4" />
                        Ir a Bodega y Abrir Cofres 3D
                      </button>
                    )}
                  </div>
                )}

                {summaryInfo.streakChest && (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/45 px-3 py-2 text-xs font-extrabold text-[#4ADE80] text-center">
                      🎁 ¡Completaste {summaryInfo.streakCount} días seguidos! Recompensa desbloqueada:
                    </div>
                    <ChestRewardCard chest={summaryInfo.streakChest} compact />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSummaryInfo(null);
                    onNavigateToCharacter();
                  }}
                  className="min-h-[46px] w-full rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-sm font-bold"
                >
                  Ver Mi Guerrero
                </button>
              </div>
            );
          })()}
        </Modal>
      </>
    );
  }

  const idleStreak = computeDailyStreakSummary(user);

  // IDLE VIEW: ROUTINES + GENERATOR + MANUAL BUILDER + CATALOG
  const pausedSessionSummary =
    activeWorkout && activeWorkout.pausedForLater
      ? (() => {
          const done = activeWorkout.exercises.reduce(
            (acc, ex) => acc + ex.sets.filter((s) => s.done).length,
            0
          );
          const total = activeWorkout.exercises.reduce(
            (acc, ex) => acc + ex.sets.length,
            0
          );
          const pendingExCount = activeWorkout.exercises.filter((ex) =>
            ex.sets.some((s) => !s.done)
          ).length;
          return { done, total, pendingExCount };
        })()
      : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Recordatorio suave de rutina a medias */}
      {activeWorkout && activeWorkout.pausedForLater && pausedSessionSummary && (
        <section className="rounded-2xl border border-[#F59E0B]/55 bg-gradient-to-br from-[#141007] to-[#0A0B0F] p-4 flex flex-col gap-2.5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#FBBF24] flex items-center gap-1.5">
                <Pause className="w-3.5 h-3.5 shrink-0" />
                <span>Sesión en curso pausada</span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-[#F1F5F9] truncate mt-0.5">
                {activeWorkout.name}
              </h3>
              <p className="text-xs text-[#CBD5E1] tabular-nums mt-0.5">
                Llevas{' '}
                <strong className="text-[#FACC15]">
                  {pausedSessionSummary.done}/{pausedSessionSummary.total} series
                </strong>
                {pausedSessionSummary.pendingExCount > 0
                  ? ` · ${pausedSessionSummary.pendingExCount} ${
                      pausedSessionSummary.pendingExCount === 1
                        ? 'ejercicio pendiente'
                        : 'ejercicios con series pendientes'
                    }`
                  : ' · ¡Todas las series marcadas!'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmPausedDiscard(false);
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  pausedForLater: false,
                }));
              }}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-[#030406] text-xs font-black inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Retomar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmPausedDiscard(false);
                const elapsedSec = Math.max(
                  1,
                  Math.floor((Date.now() - activeWorkout.startedAt) / 1000)
                );
                setFinishMinutesInput(String(Math.floor(elapsedSec / 60)));
                setFinishSecondsInput(String(elapsedSec % 60));
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  pausedForLater: false,
                }));
                setFinishModalOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-[#38BDF8]/50 text-[#38BDF8] text-xs font-extrabold"
            >
              🏁 Revisar y terminar
            </button>

            {confirmPausedDiscard ? (
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPausedDiscard(false);
                    onCancelActiveWorkout();
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[#EF4444]/20 border border-[#EF4444]/50 text-[#FCA5A5] text-xs font-bold"
                >
                  Confirmar descarte
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmPausedDiscard(false)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#94A3B8]"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmPausedDiscard(true)}
                className="min-h-[40px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] text-[#94A3B8] hover:text-[#FCA5A5] text-xs font-bold ml-auto"
              >
                Descartar
              </button>
            )}
          </div>
        </section>
      )}

      <section className="bg-[#0A0B0F] border border-[#FACC15]/40 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-[#F1F5F9]">
                Centro de Entrenamiento
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#07080B] border border-[#F97316]/45 text-[11px] font-extrabold text-[#F97316] tabular-nums">
                <Flame className="w-3 h-3" />
                Racha: {idleStreak.currentStreak}{' '}
                {idleStreak.currentStreak === 1 ? 'día' : 'días'}
                {idleStreak.pausedOnSunday ? ' · Pausa dom.' : ''}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#07080B] border border-[#22C55E]/40 text-[11px] font-bold text-[#4ADE80] tabular-nums">
                <Gift className="w-3 h-3" />
                {idleStreak.currentStreak > 0 &&
                idleStreak.currentStreak % 2 === 1
                  ? '1 día más → Cofre de Racha'
                  : '2 días seguidos → Cofre de Racha'}
              </span>
              {furyRemainingMs > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-400/50 text-[11px] font-black text-rose-200 tabular-nums">
                  <Flame className="w-3 h-3 text-rose-400" />
                  Modo Furia +{FURY_MODE_ATK_BONUS_PCT}% ATK ·{' '}
                  {formatFuryCountdown(furyRemainingMs)}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#8A92A2] mt-0.5">
              Completa series y gana energía (1 XP por cada 20 kg) + 6h de Modo Furia y Cofre en Bodega
            </p>
          </div>
          <button
            type="button"
            onClick={onStartFreeWorkout}
            className="min-h-[46px] w-full sm:w-auto px-5 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-sm font-black whitespace-nowrap shadow-[0_0_14px_rgba(29,78,216,0.28)] inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Entrenamiento Libre
          </button>
        </div>

        {/* Misiones Diarias (3) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          {dailyMissionsSnapshot.missions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            return (
              <div
                key={m.id}
                className={`rounded-xl border px-3 py-2 space-y-1 ${
                  m.completed
                    ? 'bg-emerald-950/20 border-emerald-400/45'
                    : 'bg-[#07080B] border-[#1B1E26]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                  <span className="text-white truncate">
                    {m.icon} {m.title}
                  </span>
                  <span className={m.completed ? 'text-emerald-300' : 'text-slate-400'}>
                    {m.progress}/{m.target}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-[#151822] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: m.completed ? '#34D399' : '#2DD4BF',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9.5px] text-slate-400 tabular-nums">
                  <span>
                    {SECONDARY_CURRENCY_ICON} +{m.rewardSecondary} · 🪙 +{m.rewardCoins} · +{m.rewardXp} XP
                  </span>
                  <span className={m.completed ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                    {m.completed ? '✓ Reclamada' : 'Hoy'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setAiFolderId(activeFolder ? activeFolder.id : '');
              setAiOpen(true);
            }}
            className="min-h-[42px] px-3 rounded-xl bg-[#0EA5E9]/15 border border-[#38BDF8]/45 hover:border-[#38BDF8] text-[#38BDF8] text-xs sm:text-sm font-extrabold text-center leading-tight"
          >
            ⚡ Rutina Automática
          </button>
          <button
            type="button"
            onClick={() => openBuilder()}
            className="min-h-[42px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs sm:text-sm font-bold text-[#F1F5F9] text-center leading-tight"
          >
            ✏️ Crear Rutina
          </button>
        </div>

        <button
          type="button"
          onClick={() => openSelector('catalog')}
          className="min-h-[38px] px-3.5 rounded-xl bg-[#07080B] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-bold text-[#94A3B8] hover:text-[#F1F5F9] flex items-center justify-between gap-2"
        >
          <span>📚 Catálogo de Ejercicios ({allExercises.length}) + Personalizados</span>
          <ChevronRight className="w-4 h-4 shrink-0 text-[#38BDF8]" />
        </button>
      </section>

      <WellnessTrackerSection
        user={user}
        pedometerStatus={pedometerStatus}
        hasMotionEvents={hasMotionEvents}
        keepAliveEnabled={keepAliveEnabled}
        wakeLockActive={wakeLockActive}
        wakeLockSupported={wakeLockSupported}
        onToggleKeepAlive={onToggleKeepAlive}
        onRequestPedometerPermission={onRequestPedometerPermission}
        reminderSupported={reminderSupported}
        reminderPermission={reminderPermission}
        reminderEnabled={reminderEnabled}
        hoursSinceActivity={hoursSinceActivity}
        onRequestReminderPermission={onRequestReminderPermission}
        onRefreshReminderPermission={onRefreshReminderPermission}
        onToggleReminder={onToggleReminder}
        onTestReminder={onTestReminder}
        onUpdateWellness={onUpdateWellness}
        onToast={onToast}
      />

      <section className="flex flex-col gap-3.5">
        {activeFolder ? (
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveFolderId(null)}
                  className="min-h-[38px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Carpetas
                </button>
                <div className="min-w-0 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <h3 className="text-base font-extrabold text-[#F1F5F9] truncate">
                    {activeFolder.name}
                  </h3>
                  <span className="text-xs font-bold text-[#8A92A2] tabular-nums shrink-0">
                    ({visibleRoutines.length})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditFolderModal(activeFolder)}
                  className="min-h-[38px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Editar / Rutinas
                </button>
                <button
                  type="button"
                  onClick={() => openBuilder(undefined, activeFolder.id)}
                  className="min-h-[38px] px-3 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nueva rutina
                </button>
                <button
                  type="button"
                  aria-label={`Eliminar carpeta ${activeFolder.name}`}
                  onClick={() => setConfirmDeleteFolderId(activeFolder.id)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#FCA5A5]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#F1F5F9]">
                Mis Rutinas ({routines.length})
              </h3>
              <span className="text-xs text-[#8A92A2]">
                Organiza tus rutinas por carpetas o entrena en 1 toque
              </span>
            </div>
            <button
              type="button"
              onClick={openCreateFolderModal}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              Nueva carpeta
            </button>
          </div>
        )}

        {!activeFolder && folders.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {folders.map((folder) => {
              const inside = routines.filter((r) => r.folderId === folder.id);
              const previewNames = inside
                .slice(0, 3)
                .map((r) => r.name)
                .join(' · ');
              return (
                <div
                  key={folder.id}
                  className="bg-[#0A0B0F] border border-[#1B1E26] hover:border-[#38BDF8]/60 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(folder.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#101218] border border-[#1B1E26] flex items-center justify-center text-[#38BDF8] shrink-0">
                      <Folder className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#F1F5F9] truncate">
                          {folder.name}
                        </span>
                        <span className="text-xs font-bold text-[#38BDF8] tabular-nums shrink-0">
                          {inside.length} {inside.length === 1 ? 'rutina' : 'rutinas'}
                        </span>
                      </div>
                      <p className="text-xs text-[#8A92A2] truncate mt-0.5">
                        {inside.length > 0
                          ? `${previewNames}${inside.length > 3 ? ` · +${inside.length - 3} más` : ''}`
                          : 'Carpeta vacía · Toca para agregar rutinas'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8A92A2] shrink-0" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Editar carpeta ${folder.name}`}
                    onClick={() => openEditFolderModal(folder)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#101218] border border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9] flex items-center justify-center shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {visibleRoutines.length === 0 ? (
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-6 text-center flex flex-col items-center gap-3">
            <p className="text-sm text-[#8A92A2]">
              {activeFolder
                ? `La carpeta "${activeFolder.name}" aún no tiene rutinas.`
                : folders.length > 0
                ? 'Todas tus rutinas están organizadas dentro de tus carpetas.'
                : 'No tienes rutinas aún. Crea una manualmente o usa el generador automático.'}
            </p>
            {activeFolder && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditFolderModal(activeFolder)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-bold text-[#F1F5F9]"
                >
                  Agregar rutinas existentes
                </button>
                <button
                  type="button"
                  onClick={() => openBuilder(undefined, activeFolder.id)}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-xs font-extrabold text-[#F1F5F9]"
                >
                  + Crear nueva rutina aquí
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleRoutines.map((r) => {
              const muscleSetsMap = new Map<ExerciseMuscle, number>();
              let totalRoutineSets = 0;
              const allExerciseItems = r.exercises
                .map((re) => {
                  const ex = getExerciseById(re.exId, user);
                  if (!ex) return null;
                  const setsCount = re.plannedSets?.length || re.sets || 1;
                  totalRoutineSets += setsCount;
                  muscleSetsMap.set(
                    ex.muscle,
                    (muscleSetsMap.get(ex.muscle) || 0) + setsCount
                  );
                  return {
                    id: `${re.exId}_${setsCount}`,
                    name: ex.name,
                    detail: re.targetReps
                      ? `${setsCount}×${re.targetReps}`
                      : `${setsCount} s`,
                  };
                })
                .filter(
                  (item): item is { id: string; name: string; detail: string } =>
                    Boolean(item)
                );
              const muscleSetsList = Array.from(muscleSetsMap.entries());

              const isExpanded = Boolean(expandedRoutineIds[r.id]);
              const visibleExercises = isExpanded
                ? allExerciseItems
                : allExerciseItems.slice(0, 3);
              const hiddenCount = Math.max(0, allExerciseItems.length - 3);
              const isStoryRoutine =
                (user.storyRoutineId || user.routines[0]?.id) === r.id;

              return (
                <article
                  key={r.id}
                  className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-base font-extrabold text-[#F1F5F9] leading-snug truncate">
                          {r.name}
                        </h4>
                        <div className="text-xs text-[#8A92A2] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-[#38BDF8] font-semibold">
                            {r.exercises.length}{' '}
                            {r.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                            {totalRoutineSets > 0 ? ` · ${totalRoutineSets} series` : ''}
                          </span>
                          <span>·</span>
                          <span
                            className={
                              r.published
                                ? 'text-[#22C55E] font-semibold'
                                : 'text-[#8A92A2]'
                            }
                          >
                            {r.published ? '🌐 Pública' : 'Privada'}
                          </span>
                          {r.author && r.author !== user.username && (
                            <span className="text-[#A855F7]">· De {r.author}</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartRoutineWorkout(r.id)}
                        className="min-h-[40px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Entrenar
                      </button>
                    </div>

                    {muscleSetsList.length > 0 && (
                      <div className="mt-2 text-[11px] text-[#94A3B8] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold text-[#64748B]">Series:</span>
                        {muscleSetsList.map(([muscle, count]) => (
                          <span key={muscle} className="font-semibold text-[#CBD5E1]">
                            {muscle} <strong className="text-[#38BDF8]">{count}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {allExerciseItems.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {visibleExercises.map((item, idx) => (
                          <span
                            key={`${item.id}_${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#07080B] border border-[#1B1E26] text-[11px] text-[#CBD5E1] max-w-full"
                          >
                            <span className="truncate max-w-[160px] font-semibold">
                              {item.name}
                            </span>
                            <span className="text-[#38BDF8] font-bold tabular-nums shrink-0">
                              {item.detail}
                            </span>
                          </span>
                        ))}
                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRoutineIds((prev) => ({
                                ...prev,
                                [r.id]: !prev[r.id],
                              }))
                            }
                            className="px-2 py-1 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[11px] font-bold text-[#38BDF8] tabular-nums"
                          >
                            {isExpanded ? 'Ver menos' : `+${hiddenCount} más`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#1B1E26]">
                    <button
                      type="button"
                      onClick={() => openBuilder(r)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[11px] font-bold text-[#F1F5F9] inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveRoutineId(r.id)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[11px] font-bold text-[#F1F5F9] inline-flex items-center gap-1"
                    >
                      <FolderInput className="w-3 h-3 text-[#38BDF8]" />
                      Carpeta
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetStoryRoutine(r.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${
                        isStoryRoutine
                          ? 'bg-[#FACC15]/15 border-[#FACC15] text-[#FACC15]'
                          : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {isStoryRoutine ? '⭐ Historia' : 'Historia'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePublishRoutine(r.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border ${
                        r.published
                          ? 'bg-[#0EA5E9]/18 border-[#38BDF8]/60 text-[#38BDF8]'
                          : 'bg-[#101218] border-[#1B1E26] text-[#CBD5E1] hover:border-[#38BDF8]'
                      }`}
                    >
                      {r.published ? '🌐 Pública' : 'Publicar'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar ${r.name}`}
                      onClick={() => setConfirmDeleteRoutineId(r.id)}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#FCA5A5] ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <RoutineBuilderOverlay
        open={builderOpen && builderDraft !== null}
        draft={builderDraft}
        user={user}
        selectedIdx={builderSelectedIdx}
        onSelectIdx={setBuilderSelectedIdx}
        onChangeDraft={setBuilderDraft}
        onOpenAddExercise={() => openSelector('builder')}
        onOpenReplaceExercise={(idx) => openSelector('replace', idx)}
        onOpenTutorial={(exId) => setTutorialExId(exId)}
        onClose={() => setBuilderOpen(false)}
        onSave={(savedRoutine) => {
          onSaveRoutine(savedRoutine);
          setBuilderOpen(false);
        }}
        onToast={onToast}
      />

      {/* AI / Smart Routine Generator Modal */}
      <Modal
        open={aiOpen}
        title="Generador Automático de Rutinas"
        onClose={() => setAiOpen(false)}
      >
        <p className="text-sm text-[#8A92A2]">
          Configura tu objetivo, días y lugar. El sistema creará un split completo adaptado para ti.
        </p>

        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Objetivo principal
            </label>
            <select
              value={aiGoal}
              onChange={(e) => setAiGoal(e.target.value)}
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
            >
              <option value="hipertrofia">
                Hipertrofia (Ganancia muscular y estética)
              </option>
              <option value="powerbuilding">
                Powerbuilding (Fuerza base + Hipertrofia)
              </option>
              <option value="powerlifting">
                Powerlifting (Sentadilla, Banca y Peso Muerto)
              </option>
              <option value="fuerza">Fuerza Máxima General</option>
              <option value="calistenia">
                Calistenia y Habilidades (Muscle-up, Pino, Fuerza)
              </option>
              <option value="definicion">
                Pérdida de Grasa / Acondicionamiento Metabólico
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Lugar / Equipo
              </label>
              <select
                value={aiPlace}
                onChange={(e) =>
                  setAiPlace(e.target.value as 'gym' | 'home' | 'calistenia')
                }
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
              >
                <option value="gym">Gimnasio Completo</option>
                <option value="home">Casa (Básico / Mancuernas)</option>
                <option value="calistenia">Calistenia / Parque</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Días por semana
              </label>
              <select
                value={aiDays}
                onChange={(e) => setAiDays(parseInt(e.target.value, 10))}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
              >
                <option value={2}>2 días (Full Body)</option>
                <option value={3}>3 días (Full Body / PPL)</option>
                <option value={4}>4 días (Torso / Pierna)</option>
                <option value={5}>5 días (PPL + Upper/Lower)</option>
                <option value={6}>6 días (Push / Pull / Legs ×2)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Nivel de experiencia
            </label>
            <select
              value={aiLevel}
              onChange={(e) => setAiLevel(e.target.value)}
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
            >
              <option value="principiante">Principiante</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </div>

          {folders.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
                Guardar en carpeta (opcional)
              </label>
              <select
                value={aiFolderId}
                onChange={(e) => setAiFolderId(e.target.value)}
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3 text-sm text-[#F1F5F9]"
              >
                <option value="">Sin carpeta (Lista principal)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    📁 {f.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm text-[#F1F5F9] cursor-pointer">
            <input
              type="checkbox"
              checked={aiPublish}
              onChange={(e) => setAiPublish(e.target.checked)}
              className="w-4 h-4 accent-[#38BDF8]"
            />
            Publicar rutinas generadas en la comunidad
          </label>

          <button
            type="button"
            onClick={() => {
              const generated = buildSmartRoutines({
                goal: aiGoal,
                place: aiPlace,
                days: aiDays,
                level: aiLevel,
                publish: aiPublish,
                username: user.username,
              });
              onAddGeneratedRoutines(generated, aiFolderId || undefined);
              setAiOpen(false);
            }}
            className="min-h-[46px] w-full rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-sm font-bold"
          >
            ⚡ Generar Mis Rutinas
          </button>
        </div>
      </Modal>

      {/* Create / Edit Routine Folder Modal (with multi-routine selection) */}
      <Modal
        open={folderModalOpen}
        title={editingFolderId ? 'Editar Carpeta' : 'Nueva Carpeta de Rutinas'}
        onClose={() => setFolderModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Nombre de la carpeta
            </label>
            <input
              value={folderNameInput}
              onChange={(e) => setFolderNameInput(e.target.value)}
              placeholder="Ej: Push / Pull / Legs, Volumen, Casa..."
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm font-bold text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#8A92A2]">
                Rutinas dentro de esta carpeta ({folderRoutineIds.length})
              </span>
              {routines.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFolderRoutineIds(
                      folderRoutineIds.length === routines.length
                        ? []
                        : routines.map((r) => r.id)
                    )
                  }
                  className="text-[11px] font-bold text-[#38BDF8]"
                >
                  {folderRoutineIds.length === routines.length
                    ? 'Quitar todas'
                    : 'Seleccionar todas'}
                </button>
              )}
            </div>

            {routines.length === 0 ? (
              <p className="text-xs text-[#8A92A2] rounded-xl bg-[#07080B] border border-[#1B1E26] p-3">
                Aún no tienes rutinas creadas. Guarda la carpeta y luego crea rutinas directamente dentro de ella.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {routines.map((r) => {
                  const checked = folderRoutineIds.includes(r.id);
                  const otherFolder =
                    r.folderId && r.folderId !== editingFolderId
                      ? folders.find((f) => f.id === r.folderId)
                      : null;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleFolderRoutineSelection(r.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        checked
                          ? 'bg-[#1E40AF]/25 border-[#38BDF8]/60 text-[#F1F5F9]'
                          : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F1F5F9] truncate">
                          {r.name}
                        </div>
                        <div className="text-[11px] text-[#8A92A2] truncate">
                          {r.exercises.length} ejercicios
                          {otherFolder ? ` · En "${otherFolder.name}"` : ''}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#1D4ED8] border-[#38BDF8] text-[#F1F5F9]'
                            : 'bg-[#101218] border-[#1B1E26]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveFolderModal}
            className="min-h-[44px] w-full rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            {editingFolderId ? 'Guardar cambios' : 'Crear carpeta'}
          </button>
        </div>
      </Modal>

      {/* Move Single Routine to Folder Modal */}
      <Modal
        open={moveRoutineId !== null}
        title="Mover Rutina a Carpeta"
        onClose={() => setMoveRoutineId(null)}
        maxWidthClass="max-w-md"
      >
        {moveRoutineId && (() => {
          const targetRoutine = routines.find((r) => r.id === moveRoutineId);
          if (!targetRoutine) return null;
          return (
            <div className="flex flex-col gap-2.5">
              <p className="text-xs text-[#8A92A2]">
                Elige dónde guardar <strong className="text-[#F1F5F9]">{targetRoutine.name}</strong>:
              </p>
              <button
                type="button"
                onClick={() => {
                  onMoveRoutineToFolder(targetRoutine.id, null);
                  setMoveRoutineId(null);
                  onToast('Rutina movida a la lista principal.');
                }}
                className={`min-h-[42px] px-3.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                  !targetRoutine.folderId || !folderIdsSet.has(targetRoutine.folderId)
                    ? 'bg-[#1E40AF]/25 border-[#38BDF8]/60 text-[#F1F5F9]'
                    : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                }`}
              >
                <span>Sin carpeta (Lista principal)</span>
                {(!targetRoutine.folderId || !folderIdsSet.has(targetRoutine.folderId)) && (
                  <Check className="w-4 h-4 text-[#38BDF8]" />
                )}
              </button>

              {folders.map((f) => {
                const isCurrent = targetRoutine.folderId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onMoveRoutineToFolder(targetRoutine.id, f.id);
                      setMoveRoutineId(null);
                      onToast(`Rutina movida a "${f.name}".`);
                    }}
                    className={`min-h-[42px] px-3.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                      isCurrent
                        ? 'bg-[#1E40AF]/25 border-[#38BDF8]/60 text-[#F1F5F9]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#F1F5F9] hover:border-[#38BDF8]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Folder className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    {isCurrent && <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  const rid = targetRoutine.id;
                  setMoveRoutineId(null);
                  setEditingFolderId(null);
                  setFolderNameInput('');
                  setFolderRoutineIds([rid]);
                  setFolderModalOpen(true);
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 mt-1"
              >
                <FolderPlus className="w-4 h-4" />
                Crear nueva carpeta con esta rutina
              </button>
            </div>
          );
        })()}
      </Modal>

      {/* Confirm Delete Folder Modal */}
      <Modal
        open={confirmDeleteFolderId !== null}
        title="Eliminar Carpeta"
        onClose={() => setConfirmDeleteFolderId(null)}
      >
        <p className="text-sm text-[#8A92A2]">
          ¿Seguro que deseas eliminar esta carpeta? Tus rutinas NO se borrarán: volverán a la lista principal.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => setConfirmDeleteFolderId(null)}
            className="min-h-[42px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirmDeleteFolderId) {
                onDeleteFolder(confirmDeleteFolderId);
                if (activeFolderId === confirmDeleteFolderId) {
                  setActiveFolderId(null);
                }
              }
              setConfirmDeleteFolderId(null);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
          >
            Eliminar carpeta
          </button>
        </div>
      </Modal>

      {/* Confirm Delete Routine Modal */}
      <Modal
        open={confirmDeleteRoutineId !== null}
        title="Eliminar Rutina"
        onClose={() => setConfirmDeleteRoutineId(null)}
      >
        <p className="text-sm text-[#8A92A2]">
          ¿Seguro que deseas eliminar esta rutina de tu lista?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => setConfirmDeleteRoutineId(null)}
            className="min-h-[42px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirmDeleteRoutineId) {
                onDeleteRoutine(confirmDeleteRoutineId);
              }
              setConfirmDeleteRoutineId(null);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
          >
            Eliminar
          </button>
        </div>
      </Modal>

      {renderSharedModals()}
    </div>
  );
}
