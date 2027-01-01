import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  Bell,
  BellOff,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Dumbbell,
  Eye,
  Flame,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Gift,
  Link2,
  Maximize2,
  Minus,
  Moon,
  MoreVertical,
  Pause,
  Pencil,
  Percent,
  Play,
  PlayCircle,
  Plus,
  Repeat,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Star,
  StickyNote,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  WorkoutSetType,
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
  getGlobalDisplayRecords,
  getGlobalExerciseBaseline,
  getLastExerciseSetsHistory,
  getLevelInfo,
  getRecentExerciseSessionsHistory,
  reorderArrayItem,
  unlockRestAudio,
} from '../utils/animefit';
import { PedometerStatus } from '../hooks/useAutoPedometer';
import { AchievementsPanel } from './AchievementsPanel';
import { BoxingBellModal } from './BoxingBellModal';
import { ConsistencyHeatmapCard } from './ConsistencyHeatmapCard';
import { DraggableExerciseStrip } from './DraggableExerciseStrip';
import { ExerciseSvg } from './ExerciseSvg';
import { GhostDuelBanner } from './GhostDuelBanner';
import { GymBossRaidCard } from './GymBossRaidCard';
import { GymRanksCard } from './GymRanksCard';
import { GymTitlesCard } from './GymTitlesCard';
import { HiitTimerModal } from './HiitTimerModal';
import { HydrationFuelTip } from './HydrationFuelTip';
import { MesocyclePanel } from './MesocyclePanel';
import { Modal } from './Modal';
import { MuscleBalanceCard } from './MuscleBalanceCard';
import { MuscleFatigueHeatmap } from './MuscleFatigueHeatmap';
import { OneRmCalculatorCard } from './OneRmCalculatorCard';
import { OneRmGoalsCard } from './OneRmGoalsCard';
import { OneRmTrendModal } from './OneRmTrendModal';
import { PlateCalculatorModal } from './PlateCalculatorModal';
import { PostWorkoutToastCard } from './PostWorkoutToastCard';
import { ProgressComparisonCard } from './ProgressComparisonCard';
import { RealLifeStrengthCard } from './RealLifeStrengthCard';
import { RoutineBuilderOverlay } from './RoutineBuilderOverlay';
import { SessionFeelingsCard } from './SessionFeelingsCard';
import { SleepPerformanceTrendCard } from './SleepPerformanceTrendCard';
import { DeloadBannerCard } from './DeloadBannerCard';
import { DuplicateRoutineVariantModal } from './DuplicateRoutineVariantModal';
import { EquipmentModeBar } from './EquipmentModeBar';
import { ExerciseCompareCard } from './ExerciseCompareCard';
import { MobilityWarmupModal } from './MobilityWarmupModal';
import { MondayWeeklyRecapTrigger } from './MondayWeeklyRecapModal';
import { MonthlyShareCardModal } from './MonthlyShareCardModal';
import { OneRmPercentModal } from './OneRmPercentModal';
import { QuickBackupCard } from './QuickBackupCard';
import { ReorderExercisesModal } from './ReorderExercisesModal';
import { RoutineShareCardModal } from './RoutineShareCardModal';
import { StreakShieldCard } from './StreakShieldCard';
import { TempoMetronomeBar } from './TempoMetronomeBar';
import { TodayRoutineShortcutCard } from './TodayRoutineShortcutCard';
import { WarmupGeneratorModal } from './WarmupGeneratorModal';
import { WarriorCardModal } from './WarriorCardModal';
import { WeeklySundaySummaryModal } from './WeeklySundaySummary';
import { WeeklyVolumeGoalCard } from './WeeklyVolumeGoalCard';
import { WarmupPrepChecklist } from './WarmupPrepChecklist';
import type { AnimeFitUserBackupPayload } from '../utils/backupJson';
import {
  loadDeloadMode,
  saveDeloadMode,
  type DeloadModeState,
} from '../utils/deloadMode';
import {
  getEquipmentModeLabel,
  isExerciseCompatibleWithMode,
  loadEquipmentMode,
  saveEquipmentMode,
  suggestEquipmentSubstitutes,
  type EquipmentMode,
} from '../utils/equipmentMode';
import {
  evaluateDoubleProgression,
  isLikelyCompoundExercise,
} from '../utils/doubleProgression';
import {
  classifySetLoadZone,
  EXERCISE_FEELING_META,
} from '../utils/exerciseFeelings';
import { getExerciseTechniqueGuide } from '../utils/techniqueGuides';
import {
  buildSleepHoursUpdate,
  getLocalDateKey,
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
import { getStreakCombatAdvantage } from '../utils/workoutFeedback';
import { loadDailyMissionsState } from '../utils/dailyMissions';
import { isBarbellExercise } from '../utils/plateCalculator';
import {
  computeProgressiveOverloadSuggestion,
  computeRampUpSets,
  evaluateSleepRirReadiness,
  getLastRecordedWeightFromHistory,
  isMainCompoundRampUpExercise,
} from '../utils/trainingIntelligence';
import {
  computeAdaptiveRestPlan,
  evaluateCheckInAdjustmentForExercise,
  evaluateCheckInPrReadiness,
  loadTodayPreWorkoutCheckIn,
  saveTodayPreWorkoutCheckIn,
  type DailyPreWorkoutCheckIn,
  type JointSeverity,
} from '../utils/preWorkoutCheckIn';
import { PreWorkoutCheckInCard } from './PreWorkoutCheckInCard';
import { PreWorkoutCheckInModal } from './PreWorkoutCheckInModal';
import { RestFocusModal } from './RestFocusModal';
import { ExerciseNotesModal } from './ExerciseNotesModal';
import { HistoryFilterPanel } from './HistoryFilterPanel';
import {
  estimateRoutineMinutes,
  evaluateLivePrCue,
  loadBarWeightsByExercise,
  loadFavoriteRoutineIds,
  loadMachineSetupsByExercise,
  saveBarWeightForExercise,
  saveMachineSetupForExercise,
  toggleFavoriteRoutineId,
  type RoutineDurationFilter,
} from '../utils/gymPreferences';
import { safeWarn } from '../utils/safeLog';
import {
  SessionShareCardModal,
  type ShareableSessionPayload,
} from './SessionShareCardModal';
import {
  triggerHapticPr,
  triggerHapticRestDone,
  triggerHapticSetDone,
} from '../utils/haptics';
import {
  buildSupersetSlotLabels,
  computeRelativeStrength,
  cycleSetType,
  detectExercisePlateaus,
  detectPlateauForExercise,
  displayToKg,
  evaluateDeloadSuggestion,
  fetchSharedRoutineByCode,
  formatAssignedDaysLabel,
  getExerciseSubstitutions,
  getMesocycleProgress,
  getRecentJointAlertForExercise,
  getWeekdayLabel,
  JOINT_META,
  kgToDisplay,
  loadDailyEnergyMap,
  loadExerciseRestMap,
  loadJointAlerts,
  loadMesocycleState,
  loadRestDefaultsByCategory,
  loadWeightUnit,
  MUSCLE_RELATED_JOINTS,
  normalizeAssignedDays,
  saveDailyEnergyMap,
  saveExerciseRestMap,
  saveJointAlerts,
  saveRestDefaultsByCategory,
  saveWeightUnit,
  SET_TYPE_META,
  shareRoutineByCode,
  toggleDayInAssignedDays,
  WEEKDAY_OPTIONS,
  type DailyEnergyMap,
  type JointAlertEntry,
  type JointId,
  type RestCategoryDefaults,
  type WeightUnit,
} from '../utils/trainingTools';
import {
  loadRestBgAlertEnabled,
  saveRestBgAlertEnabled,
  triggerBackgroundRestNotification,
} from '../utils/trainingAchievements';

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
  onRestoreBackup?: (payload: AnimeFitUserBackupPayload) => boolean | void;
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
  onRestoreBackup,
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
  const [openDayPickerRoutineId, setOpenDayPickerRoutineId] = useState<
    string | null
  >(null);
  const [moveRoutineId, setMoveRoutineId] = useState<string | null>(null);
  const [aiFolderId, setAiFolderId] = useState<string>('');
  const [missionsExpanded, setMissionsExpanded] = useState(false);

  const [restSoundEnabled, setRestSoundEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('animefit_rest_sound_v1') !== '0';
    } catch (err) {
      safeWarn('TrainTab.restSound.read', err);
      return true;
    }
  });
  const [cleanWorkoutMode, setCleanWorkoutMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('animefit_clean_train_view_v1') !== '0';
    } catch (err) {
      safeWarn('TrainTab.cleanView.read', err);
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
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [sleepStripOpen, setSleepStripOpen] = useState(false);
  const [muscleStripOpen, setMuscleStripOpen] = useState(false);
  const [warmupStripOpen, setWarmupStripOpen] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [planExpanded, setPlanExpanded] = useState(false);
  const [planDismissedKey, setPlanDismissedKey] = useState<string | null>(null);
  const [openExMenuKey, setOpenExMenuKey] = useState<string | null>(null);
  const [showAllExercises, setShowAllExercises] = useState(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const [lastCompletedSetKey, setLastCompletedSetKey] = useState<string | null>(
    null
  );
  const setFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
      if (setFlashTimerRef.current !== null) {
        window.clearTimeout(setFlashTimerRef.current);
      }
    };
  }, []);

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
  const [bilboQuickModalOpen, setBilboQuickModalOpen] = useState(false);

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

  // Plate Calculator bar preference (persisted per exercise in localStorage)
  const [barWeightsByEx, setBarWeightsByEx] = useState<Record<string, number>>(() =>
    loadBarWeightsByExercise(user.username)
  );
  const [machineSetupsByEx, setMachineSetupsByEx] = useState<Record<string, string>>(() =>
    loadMachineSetupsByExercise(user.username)
  );
  const [openSetupExKeys, setOpenSetupExKeys] = useState<Record<string, boolean>>({});
  const [favoriteRoutineIds, setFavoriteRoutineIds] = useState<string[]>(() =>
    loadFavoriteRoutineIds(user.username)
  );
  const [routineDurationFilter, setRoutineDurationFilter] =
    useState<RoutineDurationFilter>('all');
  const [restBonusAppliedSec, setRestBonusAppliedSec] = useState<number | null>(null);
  useEffect(() => {
    setBarWeightsByEx(loadBarWeightsByExercise(user.username));
    setMachineSetupsByEx(loadMachineSetupsByExercise(user.username));
    setFavoriteRoutineIds(loadFavoriteRoutineIds(user.username));
    setRestBonusAppliedSec(null);
  }, [user.username]);
  const [undoActionState, setUndoActionState] = useState<{
    label: string;
    snapshot: ActiveWorkout['exercises'];
    key: number;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const pushWorkoutUndo = (label: string, snapshot: ActiveWorkout['exercises']) => {
    const cloned = snapshot.map((exItem) => ({
      ...exItem,
      sets: exItem.sets.map((row) => ({ ...row })),
    }));
    setUndoActionState({ label, snapshot: cloned, key: Date.now() });
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoActionState(null);
      undoTimerRef.current = null;
    }, 5200);
  };

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  // Advanced training tools state (kg/lb, per-ex rest, tempo, swap, 1RM trend, share/import)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(() => loadWeightUnit());
  const toggleWeightUnit = () => {
    setWeightUnit((prev) => {
      const next: WeightUnit = prev === 'kg' ? 'lb' : 'kg';
      saveWeightUnit(next);
      onToast(
        next === 'lb'
          ? 'Vista en libras (lb). Tus récords base siguen guardados en kg.'
          : 'Vista en kilogramos (kg).'
      );
      return next;
    });
  };
  const [exerciseRestMap, setExerciseRestMap] = useState<Record<string, number>>(
    () => loadExerciseRestMap(user.username)
  );
  useEffect(() => {
    setExerciseRestMap(loadExerciseRestMap(user.username));
  }, [user.username]);
  const updateExerciseRest = (exId: string, sec: number) => {
    const clamped = Math.max(15, Math.min(420, Math.round(sec / 15) * 15));
    setExerciseRestMap((prev) => {
      const next = { ...prev, [exId]: clamped };
      saveExerciseRestMap(user.username, next);
      return next;
    });
  };
  const [restCategoryDefaults, setRestCategoryDefaults] =
    useState<RestCategoryDefaults>(() => loadRestDefaultsByCategory(user.username));
  useEffect(() => {
    setRestCategoryDefaults(loadRestDefaultsByCategory(user.username));
  }, [user.username]);
  const updateRestCategoryDefault = (kind: 'compound' | 'isolation', sec: number) => {
    const clamped = Math.max(30, Math.min(420, Math.round(sec / 15) * 15));
    setRestCategoryDefaults((prev) => {
      const next: RestCategoryDefaults =
        kind === 'compound'
          ? { ...prev, compoundSec: clamped }
          : { ...prev, isolationSec: clamped };
      saveRestDefaultsByCategory(user.username, next);
      return next;
    });
    onToast(
      kind === 'compound'
        ? `Descanso base para compuestos guardado: ${clamped}s`
        : `Descanso base para aislamiento guardado: ${clamped}s`
    );
  };
  const [percentModalState, setPercentModalState] = useState<{
    exIdx: number;
    exName: string;
    initialOneRmKg: number;
  } | null>(null);
  const [monthlyShareOpen, setMonthlyShareOpen] = useState(false);
  const [activeReorderOpen, setActiveReorderOpen] = useState(false);
  const [variantRoutine, setVariantRoutine] = useState<Routine | null>(null);
  const [openGuideExKeys, setOpenGuideExKeys] = useState<Record<string, boolean>>({});
  const [expandedSetKeys, setExpandedSetKeys] = useState<Record<string, boolean>>({});
  const [openTempoExKeys, setOpenTempoExKeys] = useState<Record<string, boolean>>({});
  const [swapTargetIdx, setSwapTargetIdx] = useState<number | null>(null);
  const [trendTarget, setTrendTarget] = useState<{ exId: string; exName: string } | null>(null);
  const [shareModalState, setShareModalState] = useState<{
    routineName: string;
    code: string;
  } | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCodeInput, setImportCodeInput] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const deloadInfo = useMemo(() => evaluateDeloadSuggestion(user), [user]);
  const exercisePlateaus = useMemo(
    () => detectExercisePlateaus(user, { minSessions: 3, maxItems: 5 }),
    [user]
  );
  const [plateausExpanded, setPlateausExpanded] = useState(false);
  const [feelingsVersion, setFeelingsVersion] = useState(0);
  const [mesoVersion, setMesoVersion] = useState(0);
  const activeMesoProgress = useMemo(() => {
    void mesoVersion;
    return getMesocycleProgress(loadMesocycleState(user.username));
  }, [user.username, mesoVersion]);
  const [plateModalState, setPlateModalState] = useState<{
    title: string;
    exId?: string;
    initialTotalKg: number;
    initialBarKg?: number;
    applyTarget?: { exIdx: number; sIdx: number };
  } | null>(null);
  const [warmupModalState, setWarmupModalState] = useState<{
    title: string;
    initialTargetKg: number;
    isBarbell: boolean;
  } | null>(null);
  const [warriorCardOpen, setWarriorCardOpen] = useState(false);
  const [hiitModalOpen, setHiitModalOpen] = useState(false);
  const [bellModalOpen, setBellModalOpen] = useState(false);
  const [mobilityModalOpen, setMobilityModalOpen] = useState(false);
  const [mondayRecapOpen, setMondayRecapOpen] = useState(false);
  const [equipmentStripOpen, setEquipmentStripOpen] = useState(false);
  const [shareRoutinePng, setShareRoutinePng] = useState<Routine | null>(null);
  const [hoySectionOpen, setHoySectionOpen] = useState(true);
  const [progresoSectionOpen, setProgresoSectionOpen] = useState(false);
  const [herramientasSectionOpen, setHerramientasSectionOpen] = useState(false);
  const checkInUndoRef = useRef<ActiveWorkout['exercises'] | null>(null);
  const [canUndoCheckInLoad, setCanUndoCheckInLoad] = useState(false);
  const [deloadModeState, setDeloadModeState] = useState<DeloadModeState>(() =>
    loadDeloadMode(user.username)
  );
  useEffect(() => {
    setDeloadModeState(loadDeloadMode(user.username));
  }, [user.username]);
  useEffect(() => {
    checkInUndoRef.current = null;
    setCanUndoCheckInLoad(false);
  }, [activeWorkout?.startedAt]);
  const [equipmentMode, setEquipmentMode] = useState<EquipmentMode>(() =>
    loadEquipmentMode(user.username)
  );
  useEffect(() => {
    setEquipmentMode(loadEquipmentMode(user.username));
  }, [user.username]);
  const handleChangeEquipmentMode = (next: EquipmentMode) => {
    setEquipmentMode(next);
    saveEquipmentMode(user.username, next);
    onToast(
      next === 'normal'
        ? 'Equipo: modo normal (todo disponible).'
        : `Equipo actualizado: ${getEquipmentModeLabel(next)}.`
    );
  };
  const handleActivateDeload = (loadPct: 85 | 90) => {
    const next: DeloadModeState = {
      active: true,
      startedAt: Date.now(),
      loadPct,
      setReduction: 1,
    };
    setDeloadModeState(next);
    saveDeloadMode(user.username, next);
    onToast(`Semana de descarga activada (${loadPct}% carga sugerida).`);
  };
  const handleDeactivateDeload = () => {
    const next: DeloadModeState = {
      active: false,
      startedAt: null,
      loadPct: 90,
      setReduction: 1,
    };
    setDeloadModeState(next);
    saveDeloadMode(user.username, next);
    onToast('Semana de descarga finalizada.');
  };
  const [smartRestEnabled, setSmartRestEnabled] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem(
        `animefit_smart_rest_v1_${(user.username || 'guest').toLowerCase()}`
      );
      return raw === null ? true : raw === '1';
    } catch (err) {
      safeWarn('TrainTab.smartRest.init', err);
      return true;
    }
  });
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        `animefit_smart_rest_v1_${(user.username || 'guest').toLowerCase()}`
      );
      setSmartRestEnabled(raw === null ? true : raw === '1');
    } catch (err) {
      safeWarn('TrainTab.smartRest.sync', err);
      setSmartRestEnabled(true);
    }
  }, [user.username]);
  const toggleSmartRest = () => {
    setSmartRestEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          `animefit_smart_rest_v1_${(user.username || 'guest').toLowerCase()}`,
          next ? '1' : '0'
        );
      } catch (err) {
        safeWarn('TrainTab.smartRest.write', err);
      }
      onToast(
        next
          ? 'Ajuste automático de descanso por energía activado.'
          : 'Ajuste de descanso por energía desactivado.'
      );
      return next;
    });
  };
  const [raidVersion, setRaidVersion] = useState(0);
  const [titleVersion, setTitleVersion] = useState(0);
  const [guidedSuperset, setGuidedSuperset] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem(
        `animefit_superset_guide_v1_${(user.username || 'guest').toLowerCase()}`
      );
      return raw === null ? true : raw === '1';
    } catch (err) {
      safeWarn('TrainTab.superset.init', err);
      return true;
    }
  });
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        `animefit_superset_guide_v1_${(user.username || 'guest').toLowerCase()}`
      );
      setGuidedSuperset(raw === null ? true : raw === '1');
    } catch (err) {
      safeWarn('TrainTab.superset.sync', err);
      setGuidedSuperset(true);
    }
  }, [user.username]);
  const toggleGuidedSuperset = () => {
    setGuidedSuperset((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          `animefit_superset_guide_v1_${(user.username || 'guest').toLowerCase()}`,
          next ? '1' : '0'
        );
      } catch (err) {
        safeWarn('TrainTab.superset.write', err);
      }
      onToast(next ? 'Modo Superserie guiado activado.' : 'Modo Superserie guiado en pausa.');
      return next;
    });
  };
  const [jointAlerts, setJointAlerts] = useState<JointAlertEntry[]>(() =>
    loadJointAlerts(user.username)
  );
  const [openJointPickerKeys, setOpenJointPickerKeys] = useState<Record<string, boolean>>({});
  const [energyMap, setEnergyMap] = useState<DailyEnergyMap>(() =>
    loadDailyEnergyMap(user.username)
  );
  useEffect(() => {
    setJointAlerts(loadJointAlerts(user.username));
    setEnergyMap(loadDailyEnergyMap(user.username));
  }, [user.username]);
  const handleToggleJointAlert = (
    joint: JointId,
    exId: string,
    exName: string
  ) => {
    setJointAlerts((prev) => {
      const todayKey = getLocalDateKey();
      const existingIdx = prev.findIndex(
        (a) =>
          a.joint === joint &&
          a.exId === exId &&
          a.dateIso.slice(0, 10) === todayKey
      );
      let next: JointAlertEntry[];
      if (existingIdx >= 0) {
        next = prev.filter((_, i) => i !== existingIdx);
      } else {
        next = [
          ...prev,
          {
            joint,
            exId,
            exName,
            dateIso: new Date().toISOString(),
            severity: 'leve',
          },
        ];
        onToast(`Molestia registrada en ${JOINT_META[joint].label}. Te avisaremos en la próxima sesión.`);
      }
      saveJointAlerts(user.username, next);
      return next;
    });
  };
  const handleClearJointAlert = (alert: JointAlertEntry) => {
    setJointAlerts((prev) => {
      const next = prev.filter(
        (a) => !(a.joint === alert.joint && a.dateIso === alert.dateIso)
      );
      saveJointAlerts(user.username, next);
      return next;
    });
    onToast(`Aviso de ${JOINT_META[alert.joint].label} marcado como resuelto.`);
  };
  const [preCheckIn, setPreCheckIn] = useState<DailyPreWorkoutCheckIn | null>(() =>
    loadTodayPreWorkoutCheckIn(user.username)
  );
  const [lastAdaptiveRestLabel, setLastAdaptiveRestLabel] = useState<string>('');
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [restFocusOpen, setRestFocusOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [notesInitialExId, setNotesInitialExId] = useState<string | null>(null);
  const [shareSessionPayload, setShareSessionPayload] =
    useState<ShareableSessionPayload | null>(null);
  const checkInPromptedRef = useRef<number | null>(null);
  useEffect(() => {
    setPreCheckIn(loadTodayPreWorkoutCheckIn(user.username));
  }, [user.username]);
  const markCheckInSeenForWorkout = (startedAt?: number) => {
    if (!startedAt) return;
    try {
      window.sessionStorage.setItem(
        `animefit_checkin_seen_v1_${user.username}_${startedAt}`,
        '1'
      );
    } catch {
      // ignore storage errors
    }
  };
  useEffect(() => {
    if (!activeWorkout || activeWorkout.pausedForLater) {
      if (!activeWorkout) {
        checkInPromptedRef.current = null;
      }
      setCheckInModalOpen(false);
      return;
    }
    const key = activeWorkout.startedAt;
    if (checkInPromptedRef.current === key) return;
    checkInPromptedRef.current = key;
    try {
      const seenKey = `animefit_checkin_seen_v1_${user.username}_${key}`;
      if (window.sessionStorage.getItem(seenKey) === '1') return;
      setCheckInModalOpen(true);
    } catch {
      setCheckInModalOpen(true);
    }
  }, [activeWorkout?.startedAt, activeWorkout?.pausedForLater, user.username]);
  const handleSetTodayEnergy = (level: number) => {
    const key = getLocalDateKey();
    setEnergyMap((prev) => {
      const next = { ...prev, [key]: level };
      saveDailyEnergyMap(user.username, next);
      return next;
    });
    setPreCheckIn((prev) => {
      const next: DailyPreWorkoutCheckIn = {
        dateKey: key,
        energy: level,
        sleepHours: prev?.sleepHours ?? null,
        joints: prev?.joints ?? [],
        jointSeverity: prev?.jointSeverity ?? 'leve',
        updatedAt: Date.now(),
      };
      saveTodayPreWorkoutCheckIn(user.username, next);
      return next;
    });
    onToast(`Energía de hoy registrada: ${level}/5`);
  };
  const handleUpdatePreCheckIn = (patch: {
    energy?: number | null;
    sleepHours?: number | null;
    joints?: import('../utils/trainingTools').JointId[];
    jointSeverity?: JointSeverity;
    timeAvailable?: import('../utils/preWorkoutCheckIn').CheckInTimeOption | null;
    stress?: import('../utils/preWorkoutCheckIn').CheckInStressOption | null;
    fuel?: import('../utils/preWorkoutCheckIn').CheckInFuelOption | null;
    equipmentMode?: EquipmentMode | null;
    intent?: import('../utils/preWorkoutCheckIn').CheckInIntentOption | null;
  }) => {
    const key = getLocalDateKey();
    setPreCheckIn((prev) => {
      const next: DailyPreWorkoutCheckIn = {
        dateKey: key,
        energy: patch.energy !== undefined ? patch.energy : (prev?.energy ?? null),
        sleepHours:
          patch.sleepHours !== undefined ? patch.sleepHours : (prev?.sleepHours ?? null),
        joints: patch.joints !== undefined ? patch.joints : (prev?.joints ?? []),
        jointSeverity:
          patch.jointSeverity !== undefined
            ? patch.jointSeverity
            : (prev?.jointSeverity ?? 'leve'),
        timeAvailable:
          patch.timeAvailable !== undefined
            ? patch.timeAvailable
            : (prev?.timeAvailable ?? null),
        stress: patch.stress !== undefined ? patch.stress : (prev?.stress ?? null),
        fuel: patch.fuel !== undefined ? patch.fuel : (prev?.fuel ?? null),
        equipmentMode:
          patch.equipmentMode !== undefined
            ? patch.equipmentMode
            : (prev?.equipmentMode ?? null),
        intent: patch.intent !== undefined ? patch.intent : (prev?.intent ?? null),
        updatedAt: Date.now(),
      };
      saveTodayPreWorkoutCheckIn(user.username, next);
      return next;
    });
    if (patch.equipmentMode !== undefined && patch.equipmentMode !== null) {
      setEquipmentMode(patch.equipmentMode);
      saveEquipmentMode(user.username, patch.equipmentMode);
    }
    if (patch.energy !== undefined && patch.energy !== null) {
      setEnergyMap((prev) => {
        const next = { ...prev, [key]: patch.energy! };
        saveDailyEnergyMap(user.username, next);
        return next;
      });
    }
    if (patch.sleepHours !== undefined && patch.sleepHours !== null) {
      const res = buildSleepHoursUpdate(user, patch.sleepHours);
      onUpdateWellness(res.nextWellness, res.bonusXp, res.toastMsg);
    }
  };

  const dailyMissionsSnapshot = useMemo(
    () => loadDailyMissionsState(user.username),
    [user.username, user.workoutsDone, user.roomBestFloor, user.secondaryCoins, summaryInfo]
  );

  const restSoundEnabledRef = useRef(restSoundEnabled);
  restSoundEnabledRef.current = restSoundEnabled;

  const [restBgAlertEnabled, setRestBgAlertEnabled] = useState<boolean>(() =>
    loadRestBgAlertEnabled()
  );
  const restBgAlertEnabledRef = useRef(restBgAlertEnabled);
  restBgAlertEnabledRef.current = restBgAlertEnabled;
  const originalDocTitleRef = useRef<string | null>(null);

  const restHeaderRef = useRef<HTMLDivElement | null>(null);
  const [isRestHeaderVisible, setIsRestHeaderVisible] = useState(true);
  const lastBeepedRestEndRef = useRef<number | null>(null);

  const toggleRestBgAlert = async () => {
    const next = !restBgAlertEnabled;
    if (next && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const res = await Notification.requestPermission();
          if (res !== 'granted') {
            onToast(
              'Notificación bloqueada: usaremos vibración y aviso en la pestaña al terminar el descanso.'
            );
          } else {
            onToast('🔔 Alerta de descanso en segundo plano activada.');
          }
        } catch {
          // ignore permission errors
        }
      } else if (Notification.permission === 'granted') {
        onToast('🔔 Alerta de descanso en segundo plano activada.');
      } else {
        onToast(
          'Permiso de notificaciones desactivado: usaremos vibración y aviso en la pestaña.'
        );
      }
    } else if (!next) {
      onToast('Alerta de descanso en segundo plano desactivada.');
    }
    setRestBgAlertEnabled(next);
    saveRestBgAlertEnabled(next);
  };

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

  // Live timer tick + background rest alert (real timestamp + visibilitychange + Notification/vibrate)
  useEffect(() => {
    if (!activeWorkout) {
      lastBeepedRestEndRef.current = null;
      if (originalDocTitleRef.current) {
        document.title = originalDocTitleRef.current;
        originalDocTitleRef.current = null;
      }
      return;
    }

    const fireRestComplete = (targetEndAt: number) => {
      if (lastBeepedRestEndRef.current === targetEndAt) return;
      lastBeepedRestEndRef.current = targetEndAt;
      onUpdateActiveWorkout((prev) =>
        prev.restEndAt === targetEndAt ? { ...prev, restEndAt: null } : prev
      );
      onToast('⏰ ¡Descanso terminado! A por la siguiente serie.');
      triggerHapticRestDone();
      if (restSoundEnabledRef.current) {
        beepRestDone();
      }
      if (restBgAlertEnabledRef.current) {
        void triggerBackgroundRestNotification(activeWorkout.name);
        if (typeof document !== 'undefined' && document.hidden) {
          if (!originalDocTitleRef.current) {
            originalDocTitleRef.current = document.title;
          }
          document.title = '⏰ ¡Descanso terminado! · ANIMEFIT';
        }
      }
    };

    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (activeWorkout.restEndAt && activeWorkout.restEndAt <= current) {
        fireRestComplete(activeWorkout.restEndAt);
      }
    }, 400);

    let bgTimeoutId: number | null = null;
    if (activeWorkout.restEndAt) {
      const msLeft = Math.max(0, activeWorkout.restEndAt - Date.now());
      const endTs = activeWorkout.restEndAt;
      bgTimeoutId = window.setTimeout(() => {
        if (Date.now() >= endTs - 200) {
          fireRestComplete(endTs);
        }
      }, msLeft);
    }

    const onVisibilityChange = () => {
      if (!document.hidden) {
        const current = Date.now();
        setNow(current);
        if (originalDocTitleRef.current) {
          document.title = originalDocTitleRef.current;
          originalDocTitleRef.current = null;
        }
        if (activeWorkout.restEndAt && activeWorkout.restEndAt <= current) {
          fireRestComplete(activeWorkout.restEndAt);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(id);
      if (bgTimeoutId !== null) window.clearTimeout(bgTimeoutId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [activeWorkout, onToast, onUpdateActiveWorkout]);

  const allExercises = useMemo(() => getAllExercisesForUser(user), [user]);
  const sleepReadiness = useMemo(() => evaluateSleepRirReadiness(user), [user]);
  const energyRestInfo = useMemo(() => {
    const todayKey = getLocalDateKey();
    const energyScore = energyMap[todayKey] || 0;
    let deltaSec = 0;
    let label = 'Estándar';
    if (energyScore === 1 || energyScore === 2 || sleepReadiness.level === 'red') {
      deltaSec = 30;
      label = energyScore > 0 && energyScore <= 2 ? 'Energía baja (+30s)' : 'Poco sueño (+30s)';
    } else if (sleepReadiness.level === 'amber') {
      deltaSec = 15;
      label = 'Sueño justo (+15s)';
    } else if (energyScore >= 5) {
      deltaSec = -15;
      label = 'Energía alta (-15s)';
    }
    return { energyScore, deltaSec, label };
  }, [energyMap, sleepReadiness.level]);

  const baseTypeAndSearchExercises = useMemo(() => {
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
      const mEquip =
        equipmentMode === 'normal' ||
        exFilterType !== 'Todos' ||
        isExerciseCompatibleWithMode(ex, equipmentMode);
      return mSearch && mType && mEquip;
    });
  }, [allExercises, exSearch, exFilterType, equipmentMode]);

  const muscleFilterCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Todos: baseTypeAndSearchExercises.length,
    };
    for (const m of MUSCLE_FILTERS) {
      if (m !== 'Todos') counts[m] = 0;
    }
    for (const ex of baseTypeAndSearchExercises) {
      counts[ex.muscle] = (counts[ex.muscle] || 0) + 1;
    }
    return counts;
  }, [baseTypeAndSearchExercises]);

  const filteredExercises = useMemo(() => {
    if (exFilterMuscle === 'Todos') return baseTypeAndSearchExercises;
    return baseTypeAndSearchExercises.filter((ex) => ex.muscle === exFilterMuscle);
  }, [baseTypeAndSearchExercises, exFilterMuscle]);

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

  const openBuilder = (
    existing?: Routine,
    defaultFolderId?: string,
    defaultDayId?: number
  ) => {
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
        assignedDays:
          typeof defaultDayId === 'number' ? [defaultDayId] : undefined,
      });
    }
    setBuilderOpen(true);
  };

  const handleToggleRoutineDay = (routineId: string, dayId: number) => {
    const target = (user.routines || []).find((r) => r.id === routineId);
    if (!target) return;
    const prevDays = normalizeAssignedDays(target.assignedDays);
    const nextDays = toggleDayInAssignedDays(prevDays, dayId);
    onSaveRoutine({
      ...target,
      assignedDays: nextDays.length > 0 ? nextDays : undefined,
    });
    const dayMeta = getWeekdayLabel(dayId);
    if (nextDays.includes(dayId)) {
      onToast(`"${target.name}" asignada a los ${dayMeta.full.toLowerCase()}.`);
    } else {
      onToast(`Se quitó ${dayMeta.full.toLowerCase()} de "${target.name}".`);
    }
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
    } else if (
      selectorMode === 'replace' &&
      activeWorkout &&
      replaceTargetIdx !== null
    ) {
      const baseline = getGlobalExerciseBaseline(user, ex.id, {
        exName: ex.name,
        isCardio: ex.isCardio,
        isBodyweight: ex.isBodyweight,
      });
      const savedNote = user.exerciseNotes?.[ex.id] || '';
      onUpdateActiveWorkout(
        (prevW) => ({
          ...prevW,
          exercises: prevW.exercises.map((it, idx) =>
            idx !== replaceTargetIdx
              ? it
              : {
                  ...it,
                  exId: ex.id,
                  exName: ex.name,
                  notes: savedNote || undefined,
                  baselinePr: baseline.bestPr,
                  baselineHasPrior: baseline.hasPriorRecord,
                }
          ),
        }),
        `Sustituido por ${ex.name}`
      );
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
  const baseVisibleRoutines = activeFolder
    ? routines.filter((r) => r.folderId === activeFolder.id)
    : routines.filter((r) => !r.folderId || !folderIdsSet.has(r.folderId));
  const favoriteSet = new Set(favoriteRoutineIds);
  const visibleRoutines = [...baseVisibleRoutines]
    .filter((r) => {
      if (routineDurationFilter === 'all') return true;
      if (routineDurationFilter === 'fav') return favoriteSet.has(r.id);
      const estMin = estimateRoutineMinutes(r, (id) => getExerciseById(id, user));
      if (routineDurationFilter === '30') return estMin > 0 && estMin <= 35;
      if (routineDurationFilter === '45') return estMin >= 36 && estMin <= 52;
      if (routineDurationFilter === '60') return estMin >= 53;
      return true;
    })
    .sort((a, b) => {
      const aFav = favoriteSet.has(a.id) ? 1 : 0;
      const bFav = favoriteSet.has(b.id) ? 1 : 0;
      return bFav - aFav;
    });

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
      border: 'border-l-4 border-l-[#E62129]',
      badge: 'bg-[#E62129]/15 border-[#E62129]/50 text-[#FCA5A5]',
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

    const remainingTimeInfo = (() => {
      let undoneSec = 0;
      let undoneCount = 0;
      activeWorkout.exercises.forEach((exItem) => {
        const def = getExerciseById(exItem.exId, user);
        const baseRest =
          exerciseRestMap[exItem.exId] ||
          (def && isLikelyCompoundExercise(def)
            ? restCategoryDefaults.compoundSec || 120
            : restCategoryDefaults.isolationSec || 75);
        exItem.sets.forEach((s) => {
          if (s.done) return;
          undoneCount += 1;
          undoneSec += 35 + baseRest;
        });
      });
      const estRemMin = undoneCount > 0 ? Math.max(1, Math.round(undoneSec / 60)) : 0;
      const elapsedMin = Math.max(0, Math.floor((now - activeWorkout.startedAt) / 60000));
      const isUnlimited = preCheckIn?.timeAvailable === '60+';
      const budgetMin =
        preCheckIn?.timeAvailable === '30'
          ? 30
          : preCheckIn?.timeAvailable === '45'
          ? 45
          : null;
      const projectedTotalMin = elapsedMin + estRemMin;
      const overByMin = budgetMin !== null ? projectedTotalMin - budgetMin : null;
      return { estRemMin, budgetMin, overByMin, undoneCount, isUnlimited };
    })();

    return (
      <div
        className={`flex flex-col gap-3.5 min-w-0 w-full max-w-full ${
          showFloatingRestBar ? 'pb-16' : ''
        }`}
      >
        <div
          ref={restHeaderRef}
          className="bg-gradient-to-r from-[#0A0B0F] to-[#120A0D] border border-[#E62129]/45 rounded-2xl p-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-bold text-[#8A92A2] tabular-nums">
              ⏱️ Tiempo activo · {doneSets}/{totalSets} series
            </div>
            <div className="text-2xl font-black text-[#FACC15] tabular-nums font-[family-name:var(--font-mono)]">
              {formatDuration(now - activeWorkout.startedAt)}
            </div>
            {!remainingTimeInfo.isUnlimited && remainingTimeInfo.undoneCount > 0 && (
              <div className="text-[10.5px] font-semibold tabular-nums mt-0.5 flex flex-wrap items-center gap-x-1.5">
                <span className="text-[#CBD5E1]">
                  ~{remainingTimeInfo.estRemMin} min restantes
                </span>
                {remainingTimeInfo.budgetMin !== null && remainingTimeInfo.overByMin !== null && (
                  <span
                    className={
                      remainingTimeInfo.overByMin > 3
                        ? 'text-orange-400 font-bold'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    ·{' '}
                    {remainingTimeInfo.overByMin > 3
                      ? `+${remainingTimeInfo.overByMin} min sobre ${remainingTimeInfo.budgetMin} min`
                      : `En tus ${remainingTimeInfo.budgetMin} min`}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-xs font-bold text-[#8A92A2] tabular-nums">
              Descanso:{' '}
              <span
                className={`font-black ${
                  isRestActive ? 'text-[#FCA5A5]' : 'text-[#8A92A2]'
                }`}
              >
                {restRemaining}
              </span>
            </div>
            {isRestActive && smartRestEnabled && lastAdaptiveRestLabel && (
              <div className="text-[10px] text-[#94A3B8] tabular-nums mt-0.5 max-w-[230px] ml-auto truncate">
                {lastAdaptiveRestLabel}
              </div>
            )}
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
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] hover:border-[#E62129]"
                >
                  {btn.label}
                </button>
              ))}
              <button
                type="button"
                aria-label="Abrir descanso en enfoque"
                title="Pantalla de descanso en enfoque"
                onClick={() => setRestFocusOpen(true)}
                className="min-h-[34px] min-w-[34px] px-2 rounded-lg border bg-[#101218] border-[#1B1E26] text-[#CBD5E1] hover:border-[#E62129] inline-flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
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
                    ? 'bg-[#E62129]/15 border-[#E62129]/45 text-[#FCA5A5]'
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
                aria-label={
                  restBgAlertEnabled
                    ? 'Desactivar alerta de descanso en segundo plano'
                    : 'Activar alerta de descanso en segundo plano'
                }
                title={
                  restBgAlertEnabled
                    ? 'Alerta en segundo plano activada (notificación/vibración)'
                    : 'Activar aviso en segundo plano al terminar el descanso'
                }
                onClick={() => void toggleRestBgAlert()}
                className={`min-h-[34px] min-w-[34px] px-2 rounded-lg border inline-flex items-center justify-center transition-colors ${
                  restBgAlertEnabled
                    ? 'bg-[#FACC15]/15 border-[#FACC15]/55 text-[#FDE047]'
                    : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                }`}
              >
                {restBgAlertEnabled ? (
                  <Bell className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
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

        {/* Compact Top Bar: Title + Terminar + ⋯ menu */}
        <div className="relative flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-black text-[#F1F5F9] truncate">
              {activeWorkout.name}
            </h2>
            <div className="text-[11px] font-bold text-[#8A92A2] tabular-nums truncate">
              {doneSets}/{totalSets} series
              {sessionMuscleStats.totalDoneVolumeKg > 0 && (
                <> · {sessionMuscleStats.totalDoneVolumeKg.toLocaleString('es-ES')} kg</>
              )}
              {activeWorkout.circuitMode && (
                <span className="text-[#C084FC]"> · Circuito ON</span>
              )}
            </div>
            {sessionMuscleStats.byMuscle.length > 0 && (
              <button
                type="button"
                onClick={() => setMuscleStripOpen((prev) => !prev)}
                className="mt-1 max-w-full flex items-center gap-x-2 overflow-x-auto no-scrollbar text-[10.5px] font-bold tabular-nums text-left"
              >
                {sessionMuscleStats.byMuscle.map((ms, idx) => {
                  const allDone = ms.totalSets > 0 && ms.doneSets >= ms.totalSets;
                  return (
                    <span
                      key={ms.muscle}
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        allDone ? 'text-emerald-400' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {idx > 0 && (
                        <span className="text-[#475569] mr-1" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span>{ms.muscle}</span>
                      <span className={allDone ? 'text-emerald-300' : 'text-[#FCA5A5]'}>
                        {ms.doneSets}/{ms.totalSets}
                      </span>
                    </span>
                  );
                })}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
              className="af-crimson-btn min-h-[38px] px-3.5 rounded-xl text-[#F1F5F9] text-xs font-black whitespace-nowrap shrink-0"
            >
              🏁 Terminar
            </button>
            <button
              type="button"
              aria-label="Más opciones del entrenamiento"
              aria-expanded={topMenuOpen}
              onClick={() => setTopMenuOpen((prev) => !prev)}
              className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                topMenuOpen
                  ? 'bg-[#E62129]/18 border-[#E62129]/60 text-[#FCA5A5]'
                  : 'bg-[#101218] border-[#1B1E26] text-[#CBD5E1] hover:border-[#E62129]/50'
              }`}
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          {topMenuOpen && (
            <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-56 rounded-2xl border border-[#262B38] bg-[#0B0D14] p-1.5 shadow-2xl flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  toggleWeightUnit();
                  setTopMenuOpen(false);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#151923] text-left text-xs font-bold text-[#F1F5F9] flex items-center justify-between gap-2"
              >
                <span>Unidad de peso</span>
                <span className="text-[11px] font-black text-[#7DD3FC]">
                  {weightUnit.toUpperCase()}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAllExercises((prev) => !prev);
                  setTopMenuOpen(false);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#151923] text-left text-xs font-bold text-[#F1F5F9] flex items-center justify-between gap-2"
              >
                <span>Vista de lista</span>
                <span className="text-[11px] font-black text-[#FCA5A5]">
                  {showAllExercises ? 'Todos' : 'Uno a la vez'}
                </span>
              </button>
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
                  setTopMenuOpen(false);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#151923] text-left text-xs font-bold text-[#F1F5F9] flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-[#C084FC]" />
                  Modo Circuito
                </span>
                <span className="text-[11px] font-black text-[#D8B4FE]">
                  {activeWorkout.circuitMode ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleCleanWorkoutMode();
                  setTopMenuOpen(false);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#151923] text-left text-xs font-bold text-[#F1F5F9] flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#FCA5A5]" />
                  Detalles extra
                </span>
                <span className="text-[11px] font-black text-[#94A3B8]">
                  {cleanWorkoutMode ? 'Ocultos' : 'Visibles'}
                </span>
              </button>
              <div className="h-px bg-[#1B1E26] my-0.5" />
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
                  setTopMenuOpen(false);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#151923] text-left text-xs font-bold text-[#FCD34D] flex items-center gap-2"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Seguir luego</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopMenuOpen(false);
                  setConfirmCancelOpen(true);
                }}
                className="min-h-[38px] px-3 rounded-xl hover:bg-[#EF4444]/15 text-left text-xs font-bold text-[#FCA5A5] flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Cancelar entreno</span>
              </button>
            </div>
          )}
        </div>

        {/* Compact active workout tool strip: 4 key actions; secondary tools live in Herramientas */}
        {!cleanWorkoutMode && (
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 pb-0.5">
            <button
              type="button"
              onClick={() => setToolsDrawerOpen((prev) => !prev)}
              className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                toolsDrawerOpen ? 'af-active-seg' : 'af-control-surface'
              }`}
            >
              <span>Herramientas</span>
              <span className="text-[10px] opacity-80">{toolsDrawerOpen ? '▴' : '▾'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobilityModalOpen(true)}
              className="min-h-[34px] px-2.5 rounded-xl af-control-surface text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <Timer className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Movilidad</span>
            </button>

            <button
              type="button"
              onClick={() => setEquipmentStripOpen((prev) => !prev)}
              className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                equipmentStripOpen || equipmentMode !== 'normal'
                  ? 'af-active-seg'
                  : 'af-control-surface'
              }`}
            >
              <ArrowLeftRight className="w-3 h-3 shrink-0" />
              <span>
                {equipmentMode === 'normal'
                  ? 'Equipo'
                  : getEquipmentModeLabel(equipmentMode)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNotesInitialExId(null);
                setNotesModalOpen(true);
              }}
              className="min-h-[34px] px-2.5 rounded-xl af-control-surface text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              <StickyNote className="w-3 h-3 shrink-0" />
              <span>Notas</span>
            </button>
          </div>
        )}

        {!cleanWorkoutMode && (() => {
          const suggestedPct = deloadModeState.active
            ? deloadModeState.loadPct
            : preCheckIn?.joints && preCheckIn.joints.length > 0
              ? preCheckIn.jointSeverity === 'media'
                ? 85
                : 90
              : (preCheckIn?.energy !== null &&
                  preCheckIn?.energy !== undefined &&
                  preCheckIn.energy <= 2) ||
                preCheckIn?.intent === 'suave'
                ? 90
                : null;
          const effEnergy = preCheckIn?.energy ?? (energyMap[getLocalDateKey()] || 0);
          const effSleep = preCheckIn?.sleepHours ?? sleepReadiness.hoursLogged;
          const lowEnergy = effEnergy > 0 && effEnergy <= 2;
          const lowSleep = effSleep > 0 && effSleep < 6.5;
          const highStress = preCheckIn?.stress === 'saturado';
          const suggestedRestBonusSec =
            lowEnergy && lowSleep
              ? 30
              : highStress
                ? 30
                : lowEnergy || lowSleep
                  ? 15
                  : null;
          return (
            <PreWorkoutCheckInCard
              checkIn={preCheckIn}
              energyFallback={energyMap[getLocalDateKey()] || 0}
              sleepFallback={sleepReadiness.hoursLogged}
              compact
              deloadActive={deloadModeState.active}
              suggestedLoadPct={suggestedPct}
              canUndoLoadPct={canUndoCheckInLoad}
              suggestedRestBonusSec={suggestedRestBonusSec}
              restBonusAppliedSec={restBonusAppliedSec}
              onApplyRestBonus={(bonusSec) => {
                onUpdateActiveWorkout(
                  (prevW) => ({
                    ...prevW,
                    restDuration: Math.min(300, (prevW.restDuration || 90) + bonusSec),
                  }),
                  `Descanso base ajustado +${bonusSec}s.`
                );
                setRestBonusAppliedSec(bonusSec);
              }}
              onApplyLoadPct={(pct) => {
                const factor = pct / 100;
                checkInUndoRef.current = activeWorkout.exercises.map((ex) => ({
                  ...ex,
                  sets: ex.sets.map((s) => ({ ...s })),
                }));
                let adjustedSets = 0;
                onUpdateActiveWorkout(
                  (prevW) => ({
                    ...prevW,
                    exercises: prevW.exercises.map((ex) => ({
                      ...ex,
                      sets: ex.sets.map((s) => {
                        if (s.done || s.weight === '' || Number(s.weight) <= 0) {
                          return s;
                        }
                        adjustedSets += 1;
                        const scaled = Math.max(
                          0.5,
                          Math.round(Number(s.weight) * factor * 2) / 2
                        );
                        return { ...s, weight: scaled };
                      }),
                    })),
                  }),
                  `Carga ajustada al ${pct}% en series pendientes (editable).`
                );
                if (adjustedSets > 0) {
                  setCanUndoCheckInLoad(true);
                } else {
                  checkInUndoRef.current = null;
                }
              }}
              onUndoLoadPct={() => {
                const prevSnapshot = checkInUndoRef.current;
                if (!prevSnapshot) return;
                onUpdateActiveWorkout(
                  (prevW) => ({
                    ...prevW,
                    exercises: prevSnapshot.map((ex, idx) => {
                      const current = prevW.exercises[idx];
                      if (!current) return ex;
                      return {
                        ...current,
                        sets: current.sets.map((s, sIdx) =>
                          s.done || !ex.sets[sIdx]
                            ? s
                            : { ...s, weight: ex.sets[sIdx].weight }
                        ),
                      };
                    }),
                  }),
                  'Pesos originales restaurados.'
                );
                checkInUndoRef.current = null;
                setCanUndoCheckInLoad(false);
              }}
              onUpdate={handleUpdatePreCheckIn}
              onOpenWizard={() => setCheckInModalOpen(true)}
            />
          );
        })()}

        {!cleanWorkoutMode && (equipmentStripOpen || equipmentMode !== 'normal') && (
          <EquipmentModeBar
            mode={equipmentMode}
            onChangeMode={handleChangeEquipmentMode}
            compact
            activeWorkout={activeWorkout}
            allExercises={allExercises}
            onQuickSubstitute={(exIdx, alt) => {
              const baseline = getGlobalExerciseBaseline(user, alt.id, {
                exName: alt.name,
                isCardio: alt.isCardio,
                isBodyweight: alt.isBodyweight,
              });
              const savedNote = user.exerciseNotes?.[alt.id] || '';
              onUpdateActiveWorkout(
                (prevW) => ({
                  ...prevW,
                  exercises: prevW.exercises.map((it, idx) =>
                    idx !== exIdx
                      ? it
                      : {
                          ...it,
                          exId: alt.id,
                          exName: alt.name,
                          notes: savedNote || undefined,
                          baselinePr: baseline.bestPr,
                          baselineHasPrior: baseline.hasPriorRecord,
                        }
                  ),
                }),
                `Cambiado a ${alt.name}`
              );
            }}
          />
        )}

        {/* Unified compact Plan de hoy banner (replaces separate stacked cards above first exercise) */}
        {!cleanWorkoutMode &&
          planDismissedKey !== String(activeWorkout.startedAt) &&
          !toolsDrawerOpen && (
            <div className="rounded-xl bg-[#0A0D14] border border-[#1E2536] px-3 py-1.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPlanExpanded((prev) => !prev)}
                  className="min-w-0 flex-1 text-left flex items-center gap-1.5 text-[#CBD5E1] hover:text-white truncate"
                >
                  <span className="font-black text-[#FACC15] shrink-0">Plan:</span>
                  <span className="truncate font-semibold">
                    Calentamiento 5m · Agua intra
                    {activeMesoProgress?.isDeloadWeek
                      ? ` · Descarga S${activeMesoProgress.currentWeek}`
                      : ''}
                    {(activeWorkout.circuitMode ||
                      activeWorkout.exercises.some((exItem) => exItem.supersetGroup)) &&
                    activeWorkout.exercises.length >= 2
                      ? ' · Circuito ON'
                      : ''}
                  </span>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPlanExpanded((prev) => !prev)}
                    className="px-2 py-0.5 rounded-lg bg-[#141824] border border-[#242C40] text-[10px] font-black text-slate-200 hover:border-[#E62129]/50"
                  >
                    {planExpanded ? 'Ocultar' : 'Ver'}
                  </button>
                  <button
                    type="button"
                    aria-label="Cerrar plan de hoy"
                    onClick={() => setPlanDismissedKey(String(activeWorkout.startedAt))}
                    className="px-1.5 py-0.5 rounded-lg text-[11px] font-black text-slate-500 hover:text-slate-200"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {planExpanded && (
                <div className="flex flex-col gap-2 pt-1 border-t border-[#1A2030]">
                  <HydrationFuelTip
                    phase="intra"
                    bodyWeightKg={user.profileSetup?.weightKg}
                    elapsedMinutes={Math.max(
                      1,
                      Math.floor((Date.now() - activeWorkout.startedAt) / 60000)
                    )}
                    compact
                  />
                  {activeMesoProgress?.isDeloadWeek && (
                    <div className="rounded-lg bg-cyan-950/55 border border-cyan-400/45 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black text-cyan-200">
                        🛌 Semana de descarga (S{activeMesoProgress.currentWeek})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          let removedTotal = 0;
                          const nextExercises = activeWorkout.exercises.map((ex) => {
                            const targetTotal = Math.max(1, Math.round(ex.sets.length * 0.6));
                            let toRemove = Math.max(0, ex.sets.length - targetTotal);
                            if (toRemove === 0) return ex;
                            const nextSets = [...ex.sets];
                            for (
                              let idx = nextSets.length - 1;
                              idx >= 0 && toRemove > 0 && nextSets.length > 1;
                              idx -= 1
                            ) {
                              if (!nextSets[idx].done) {
                                nextSets.splice(idx, 1);
                                toRemove -= 1;
                                removedTotal += 1;
                              }
                            }
                            return nextSets.length === ex.sets.length
                              ? ex
                              : { ...ex, sets: nextSets };
                          });
                          if (removedTotal > 0) {
                            onUpdateActiveWorkout((prevW) => ({
                              ...prevW,
                              exercises: nextExercises,
                            }));
                            onToast(
                              `Descarga aplicada: -${removedTotal} serie${
                                removedTotal === 1 ? '' : 's'
                              } pendiente${removedTotal === 1 ? '' : 's'} hoy.`
                            );
                          } else {
                            onToast('No había series pendientes adicionales para reducir hoy.');
                          }
                        }}
                        className="min-h-[28px] px-2 rounded-lg bg-cyan-500/20 border border-cyan-300/60 text-[10px] font-black text-cyan-100 whitespace-nowrap"
                      >
                        Reducir series (-40%)
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWarmupStripOpen((prev) => !prev)}
                      className="min-h-[28px] px-2.5 rounded-lg bg-[#1A0D0E] border border-[#E62129]/45 text-[10.5px] font-black text-[#FCA5A5]"
                    >
                      {warmupStripOpen ? 'Ocultar checklist calentamiento' : 'Abrir checklist calentamiento'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setToolsDrawerOpen(true)}
                      className="min-h-[28px] px-2.5 rounded-lg bg-[#141824] border border-[#242C40] text-[10.5px] font-black text-slate-200"
                    >
                      Abrir herramientas
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        {/* Collapsible Tools Drawer: secondary widgets tucked cleanly out of the way */}
        {!cleanWorkoutMode && toolsDrawerOpen && (
          <div className="rounded-xl bg-[#0A0C12] border border-[#242C40] p-2.5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWarmupStripOpen((prev) => !prev)}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                  warmupStripOpen ? 'af-active-seg' : 'af-control-surface'
                }`}
              >
                <Flame className="w-3 h-3 text-amber-400" />
                <span>Checklist calentamiento</span>
              </button>
              {sessionMuscleStats.byMuscle.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMuscleStripOpen((prev) => !prev)}
                  className={`min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-bold tabular-nums transition-colors ${
                    muscleStripOpen ? 'af-active-seg' : 'af-control-surface'
                  }`}
                >
                  <span>Músculos ({sessionMuscleStats.byMuscle.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleSmartRest}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-bold transition-colors ${
                  smartRestEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'af-control-surface af-muted-text'
                }`}
              >
                Descanso auto: {smartRestEnabled ? energyRestInfo.label : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setHiitModalOpen(true)}
                className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold inline-flex items-center gap-1"
              >
                <Timer className="w-3 h-3 text-amber-400" />
                <span>HIIT / Tabata</span>
              </button>
              <button
                type="button"
                onClick={() => setBellModalOpen(true)}
                className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold inline-flex items-center gap-1"
              >
                <Bell className="w-3 h-3 text-rose-400" />
                <span>Campana</span>
              </button>
              <button
                type="button"
                onClick={() => setSleepStripOpen((prev) => !prev)}
                className="min-h-[30px] px-2.5 rounded-lg af-control-surface text-[10.5px] font-bold inline-flex items-center gap-1"
              >
                <Moon className="w-3 h-3 text-amber-400" />
                <span>Sueño / RIR</span>
              </button>
            </div>

            <GhostDuelBanner
              activeWorkout={activeWorkout}
              user={user}
              weightUnit={weightUnit}
            />

            <HydrationFuelTip
              phase="intra"
              bodyWeightKg={user.profileSetup?.weightKg}
              elapsedMinutes={Math.max(
                1,
                Math.floor((Date.now() - activeWorkout.startedAt) / 60000)
              )}
              compact
            />

            {(activeWorkout.circuitMode ||
              activeWorkout.exercises.some((exItem) => exItem.supersetGroup)) &&
              activeWorkout.exercises.length >= 2 && (
                <div className="rounded-lg bg-[#A855F7]/10 border border-[#A855F7]/40 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#E9D5FF]">
                    <Repeat className="w-3.5 h-3.5 text-[#C084FC]" />
                    Circuito / Superserie activo
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleGuidedSuperset}
                      className={`min-h-[28px] px-2 rounded-lg border text-[10.5px] font-black whitespace-nowrap ${
                        guidedSuperset
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#101218] border-[#262C3D] text-slate-400'
                      }`}
                    >
                      {guidedSuperset ? 'Auto-salto: ON' : 'Auto-salto: OFF'}
                    </button>
                    {activeWorkout.circuitMode &&
                      activeWorkout.exercises.some((exItem) => !exItem.supersetGroup) && (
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
                          className="min-h-[28px] px-2 rounded-lg bg-[#A855F7]/25 border border-[#C084FC]/50 text-[10.5px] font-black text-[#F3E8FF] whitespace-nowrap"
                        >
                          Enlazar todos
                        </button>
                      )}
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Expanded Sleep/RIR panel (only when tapped) */}
        {!cleanWorkoutMode && sleepStripOpen && (
          <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3 py-2.5 flex flex-col gap-2 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-[#F1F5F9]">
                {sleepReadiness.hoursLogged > 0
                  ? `Sueño hoy: ${sleepReadiness.hoursLogged} h`
                  : 'Sueño hoy: sin registro'}{' '}
                <span className="text-[#8A92A2] font-semibold">
                  (rec. {sleepReadiness.recommendedRangeLabel})
                </span>
              </span>
              <span
                className="font-black tabular-nums"
                style={{ color: sleepReadiness.color }}
              >
                RIR {sleepReadiness.targetRirLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8] leading-snug">
              {sleepReadiness.advice}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                aria-label="Restar 0.5 horas de sueño"
                onClick={() => {
                  const next = Math.max(0, sleepReadiness.hoursLogged - 0.5);
                  const res = buildSleepHoursUpdate(user, next);
                  onUpdateWellness(res.nextWellness, res.bonusXp, res.toastMsg);
                }}
                className="min-h-[30px] px-2 rounded-lg bg-[#101218] border border-[#1B1E26] text-[#CBD5E1] text-[11px] font-black inline-flex items-center gap-0.5 tabular-nums shrink-0"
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
                    className={`min-h-[30px] px-2 rounded-lg border text-[11px] font-extrabold tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#E62129]/18 border-[#E62129] text-[#FCA5A5]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1]'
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
                className="min-h-[30px] px-2 rounded-lg bg-[#101218] border border-[#1B1E26] text-[#CBD5E1] text-[11px] font-black inline-flex items-center gap-0.5 tabular-nums shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>0.5h</span>
              </button>
            </div>
          </div>
        )}

        {/* Expanded per-muscle breakdown (only when tapped) */}
        {!cleanWorkoutMode && muscleStripOpen && sessionMuscleStats.byMuscle.length > 0 && (
          <div className="rounded-xl bg-[#0A0B0F] border border-[#1B1E26] px-3 py-2 flex flex-wrap gap-1.5">
            {sessionMuscleStats.byMuscle.map((ms) => {
              const allDone = ms.totalSets > 0 && ms.doneSets >= ms.totalSets;
              return (
                <span
                  key={ms.muscle}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[10.5px] font-bold tabular-nums ${
                    allDone
                      ? 'bg-[#22C55E]/12 border-[#22C55E]/40 text-[#4ADE80]'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#CBD5E1]'
                  }`}
                >
                  <span className="font-extrabold">{ms.muscle}</span>
                  <span className="text-[#FCA5A5]">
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
        )}

        {activeWorkout.exercises.length === 0 ? (
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-6 text-center">
            <p className="text-sm text-[#8A92A2] mb-4">
              Agrega tu primer ejercicio para comenzar a registrar series.
            </p>
            <button
              type="button"
              onClick={() => openSelector('active')}
              className="af-crimson-btn min-h-[46px] px-5 rounded-xl text-[#F1F5F9] text-sm font-bold"
            >
              + Añadir Ejercicio
            </button>
          </div>
        ) : (
          <>
            {!cleanWorkoutMode && warmupStripOpen && (
              <WarmupPrepChecklist
                sessionKey={String(activeWorkout.startedAt)}
                muscles={sessionMuscleStats.byMuscle.map((m) => m.muscle)}
                onOpenGuided={() => setMobilityModalOpen(true)}
              />
            )}
            <DraggableExerciseStrip
              items={activeWorkout.exercises}
              user={user}
              selectedIdx={Math.min(
                activeSelectedIdx,
                Math.max(0, activeWorkout.exercises.length - 1)
              )}
              onSelectIdx={(idx) => {
                if (autoAdvanceTimerRef.current !== null) {
                  window.clearTimeout(autoAdvanceTimerRef.current);
                  autoAdvanceTimerRef.current = null;
                }
                setActiveSelectedIdx(idx);
                setOpenExMenuKey(null);
                window.setTimeout(() => {
                  const cardEl = document.getElementById(`workout-ex-card-${idx}`);
                  if (cardEl) {
                    cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }
                }, 40);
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
              onOpenReorderModal={() => setActiveReorderOpen(true)}
            />
            <div className="w-full min-w-0 flex flex-col gap-2.5">
            {(() => {
              const supersetSlots = buildSupersetSlotLabels(activeWorkout.exercises);
              return activeWorkout.exercises.map((item, exIdx) => {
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
              const slotInfo = supersetSlots[exIdx] || null;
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
              const relStrength =
                !ex.isCardio && !ex.isBodyweight && bestOneRm > 0
                  ? computeRelativeStrength(
                      bestOneRm,
                      user.profileSetup?.weightKg,
                      ex.name
                    )
                  : null;
              const jointAlert = getRecentJointAlertForExercise(
                jointAlerts,
                ex.id,
                ex.muscle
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
              const checkInAdjustment = evaluateCheckInAdjustmentForExercise(
                preCheckIn,
                ex
              );
              const overloadSuggestion = computeProgressiveOverloadSuggestion({
                exercise: ex,
                prevHist,
                targetReps: item.targetReps,
                sleepReadiness,
                checkInAdjustment,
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

              const safeActiveIdx = Math.min(
                activeSelectedIdx,
                Math.max(0, activeWorkout.exercises.length - 1)
              );
              const isExpanded = showAllExercises || exIdx === safeActiveIdx;
              const isCardMenuOpen = openExMenuKey === noteKey;
              const muscleTag = ex.muscle.slice(0, 3).toUpperCase();

              if (!isExpanded) {
                return (
                  <article
                    id={`workout-ex-card-${exIdx}`}
                    key={`${item.exId}_${exIdx}`}
                    onClick={() => {
                      if (autoAdvanceTimerRef.current !== null) {
                        window.clearTimeout(autoAdvanceTimerRef.current);
                        autoAdvanceTimerRef.current = null;
                      }
                      setOpenExMenuKey(null);
                      setActiveSelectedIdx(exIdx);
                      window.setTimeout(() => {
                        const cardEl = document.getElementById(`workout-ex-card-${exIdx}`);
                        cardEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }, 40);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (autoAdvanceTimerRef.current !== null) {
                          window.clearTimeout(autoAdvanceTimerRef.current);
                          autoAdvanceTimerRef.current = null;
                        }
                        setOpenExMenuKey(null);
                        setActiveSelectedIdx(exIdx);
                      }
                    }}
                    className={`min-w-0 w-full max-w-full border rounded-xl px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                      isExerciseCompleted
                        ? 'bg-[#08130D] border-[#22C55E]/55 hover:border-[#22C55E]'
                        : groupStyle
                        ? `bg-[#0A0B0F] ${groupStyle.border} hover:border-[#E62129]/55`
                        : 'bg-[#0A0B0F] border-[#1B1E26] hover:border-[#2E3442]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`shrink-0 text-[9.5px] font-black tracking-wide px-1.5 py-0.5 rounded border ${
                          isExerciseCompleted
                            ? 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#4ADE80]'
                            : 'bg-[#101218] border-[#1B1E26] text-[#FCA5A5]'
                        }`}
                      >
                        {muscleTag}
                      </span>
                      <span
                        className={`text-sm font-bold truncate ${
                          isExerciseCompleted ? 'text-[#DCFCE7]' : 'text-[#F1F5F9]'
                        }`}
                      >
                        {ex.name}
                      </span>
                      {groupStyle && slotInfo && (
                        <span
                          className={`shrink-0 text-[9.5px] font-black px-1.5 py-0.5 rounded border ${groupStyle.badge}`}
                        >
                          {slotInfo.slotCode}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      {prBest > 0 && !cleanWorkoutMode && (
                        <span className="hidden sm:inline text-[10px] font-bold text-[#FACC15]">
                          🏆 {ex.isCardio ? prBest : kgToDisplay(prBest, weightUnit)}
                        </span>
                      )}
                      {isExerciseCompleted ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-black px-1.5 py-0.5 rounded-md bg-[#22C55E]/20 border border-[#22C55E]/55 text-[#4ADE80]">
                          <Check className="w-3 h-3 stroke-[3]" />
                          {completedSetsCount}/{totalPlannedSets}
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-[#94A3B8]">
                          {completedSetsCount}/{totalPlannedSets} series
                        </span>
                      )}
                      <ChevronDown className="w-4 h-4 text-[#64748B]" />
                    </div>
                  </article>
                );
              }

              return (
                <article
                  id={`workout-ex-card-${exIdx}`}
                  key={`${item.exId}_${exIdx}`}
                  onClick={() => setActiveSelectedIdx(exIdx)}
                  className={`relative min-w-0 w-full max-w-full border rounded-2xl p-3.5 sm:p-4 transition-all ${
                    isExerciseCompleted
                      ? 'bg-[#08130D] border-[#22C55E] shadow-[0_0_20px_rgba(34,197,94,0.16)]'
                      : groupStyle
                      ? `bg-[#0A0B0F] ${groupStyle.border} ${
                          safeActiveIdx === exIdx ? 'ring-1 ring-[#E62129]/45' : ''
                        }`
                      : safeActiveIdx === exIdx
                      ? 'bg-[#0A0B0F] border-[#E62129]/55'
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
                            {slotInfo ? `${slotInfo.slotCode} · ${effectiveGroup}` : groupStyle.label}
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-[#8A92A2] mt-1 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="text-[#FCA5A5] font-semibold">
                          {ex.muscle}
                        </span>
                        {!isExerciseCompleted && totalPlannedSets > 0 && (
                          <span className="text-[#94A3B8] font-semibold">
                            · {completedSetsCount}/{totalPlannedSets}
                          </span>
                        )}
                        {(() => {
                          if (!prevHist || ex.isCardio) return null;
                          const validNow = item.sets.filter(
                            (r) => r.done && ((Number(r.weight) || 0) > 0 || (ex.isBodyweight && (Number(r.reps) || 0) > 0))
                          );
                          if (validNow.length === 0) return null;
                          const bestWNow = Math.max(...validNow.map((r) => Number(r.weight) || 0));
                          const bestRAtWNow = Math.max(
                            ...validNow
                              .filter((r) => (Number(r.weight) || 0) === bestWNow)
                              .map((r) => Number(r.reps) || 0)
                          );
                          let deltaLabel: string | null = null;
                          let positive = true;
                          if (prevMaxWeight > 0 && bestWNow !== prevMaxWeight) {
                            const diff = kgToDisplay(bestWNow - prevMaxWeight, weightUnit);
                            positive = diff > 0;
                            deltaLabel = `${positive ? '+' : ''}${diff} ${weightUnit}`;
                          } else if (bestRAtWNow > 0 && prevMaxRepsAtTop > 0 && bestRAtWNow !== prevMaxRepsAtTop) {
                            const diffR = bestRAtWNow - prevMaxRepsAtTop;
                            positive = diffR > 0;
                            deltaLabel = `${positive ? '+' : ''}${diffR} rep${Math.abs(diffR) === 1 ? '' : 's'}`;
                          }
                          if (!deltaLabel) return null;
                          return (
                            <span
                              className={`font-extrabold ${
                                positive ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'
                              }`}
                            >
                              · {deltaLabel}
                            </span>
                          );
                        })()}
                        {prBest > 0 && (
                          <span className="text-[#FACC15] font-bold">
                            · PR {ex.isCardio ? prBest : kgToDisplay(prBest, weightUnit)}
                            {ex.isCardio ? ' min' : ` ${weightUnit}`}
                          </span>
                        )}
                        {!cleanWorkoutMode && !ex.isCardio && bestOneRm > 0 && (
                          <span className="text-[#CBD5E1] font-semibold">
                            · 1RM {kgToDisplay(bestOneRm, weightUnit)} {weightUnit}
                          </span>
                        )}
                      </div>
                      {(() => {
                        const savedSetup = machineSetupsByEx[ex.id];
                        if (!savedSetup) return null;
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenSetupExKeys((prev) => ({
                                ...prev,
                                [noteKey]: !prev[noteKey],
                              }));
                            }}
                            className="mt-0.5 text-[11px] font-semibold text-sky-300/85 hover:text-sky-200 text-left truncate max-w-full"
                          >
                            {savedSetup}
                          </button>
                        );
                      })()}
                      {!cleanWorkoutMode &&
                        liveEffectiveStatus &&
                        (liveEffectiveStatus.kind === 'beat_ctrl' ||
                          liveEffectiveStatus.kind === 'match_ctrl') && (
                          <p
                            className={`mt-1 text-[10.5px] font-semibold leading-snug ${
                              liveEffectiveStatus.kind === 'beat_ctrl'
                                ? 'text-[#4ADE80]'
                                : 'text-[#FCA5A5]'
                            }`}
                          >
                            {liveEffectiveStatus.text}
                          </p>
                        )}
                    </div>
                    <div className="relative flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Ver animación de cómo se hace ${ex.name}`}
                        title="Ver animación de cómo se hace el ejercicio"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTutorialExId(ex.id);
                        }}
                        className="min-h-[36px] px-2.5 flex items-center justify-center gap-1 rounded-lg bg-[#E62129]/12 border border-[#E62129]/45 text-[#FCA5A5] hover:border-[#E62129] text-[11px] font-extrabold"
                      >
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">Técnica</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Más opciones para ${ex.name}`}
                        title="Más opciones"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenExMenuKey((prev) => (prev === noteKey ? null : noteKey));
                        }}
                        className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border transition-colors ${
                          isCardMenuOpen || persistentNote.trim() || item.supersetGroup || jointAlert
                            ? 'bg-[#151923] border-[#E62129]/50 text-[#F1F5F9]'
                            : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isCardMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenExMenuKey(null);
                            }}
                          />
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-[calc(100%+6px)] z-40 w-56 rounded-xl bg-[#0D1017] border border-[#242938] shadow-2xl p-1.5 flex flex-col gap-0.5 text-xs"
                          >
                            <div className="px-2 py-1.5 flex items-center justify-between gap-2 border-b border-[#1B1E26] mb-0.5">
                              <span className="text-[11px] font-bold text-[#94A3B8] inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                Descanso
                              </span>
                              <div className="inline-flex items-center rounded-lg bg-[#07080B] border border-[#1B1E26] overflow-hidden">
                                <button
                                  type="button"
                                  aria-label={`Bajar descanso de ${ex.name}`}
                                  onClick={() =>
                                    updateExerciseRest(
                                      ex.id,
                                      (exerciseRestMap[ex.id] || activeWorkout.restDuration || 90) - 15
                                    )
                                  }
                                  className="min-h-[26px] px-1.5 text-[10px] font-black text-[#94A3B8] hover:text-[#F1F5F9]"
                                >
                                  -15
                                </button>
                                <span
                                  className={`px-1.5 text-[10px] font-black tabular-nums ${
                                    exerciseRestMap[ex.id] ? 'text-[#FACC15]' : 'text-[#CBD5E1]'
                                  }`}
                                >
                                  {exerciseRestMap[ex.id] || activeWorkout.restDuration || 90}s
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Subir descanso de ${ex.name}`}
                                  onClick={() =>
                                    updateExerciseRest(
                                      ex.id,
                                      (exerciseRestMap[ex.id] || activeWorkout.restDuration || 90) + 15
                                    )
                                  }
                                  className="min-h-[26px] px-1.5 text-[10px] font-black text-[#94A3B8] hover:text-[#F1F5F9]"
                                >
                                  +15
                                </button>
                              </div>
                            </div>

                            {!ex.isCardio && (
                              <div className="px-2 pb-1.5 flex flex-col gap-1 border-b border-[#1B1E26] mb-0.5">
                                <div className="flex items-center gap-1">
                                  {[60, 90, 120, 180].map((presetSec) => {
                                    const activeSec =
                                      exerciseRestMap[ex.id] || activeWorkout.restDuration || 90;
                                    return (
                                      <button
                                        key={presetSec}
                                        type="button"
                                        onClick={() => updateExerciseRest(ex.id, presetSec)}
                                        className={`flex-1 min-h-[24px] rounded-md text-[10px] font-bold tabular-nums ${
                                          activeSec === presetSec
                                            ? 'bg-[#FACC15]/20 text-[#FACC15] border border-[#FACC15]/40'
                                            : 'bg-[#07080B] text-[#94A3B8] border border-[#1B1E26]'
                                        }`}
                                      >
                                        {presetSec}s
                                      </button>
                                    );
                                  })}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const curSec =
                                      exerciseRestMap[ex.id] || activeWorkout.restDuration || 90;
                                    updateRestCategoryDefault(
                                      isLikelyCompoundExercise(ex) ? 'compound' : 'isolation',
                                      curSec
                                    );
                                  }}
                                  className="w-full min-h-[24px] rounded-md text-[10px] font-semibold text-[#94A3B8] hover:text-[#FACC15] text-left px-1"
                                >
                                  Recordar como base ({isLikelyCompoundExercise(ex) ? 'compuestos' : 'aislamiento'})
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => {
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
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Link2 className="w-3.5 h-3.5 text-[#D8B4FE]" />
                                Superserie / Circuito
                              </span>
                              <span className="text-[10px] font-bold text-[#94A3B8]">
                                {item.supersetGroup || 'Off'}
                              </span>
                            </button>

                            {exIdx < activeWorkout.exercises.length - 1 &&
                              (!item.supersetGroup ||
                                activeWorkout.exercises[exIdx + 1]?.supersetGroup !== item.supersetGroup) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextGroup =
                                      item.supersetGroup ||
                                      (activeWorkout.exercises.some((e) => e.supersetGroup === 'Sup. A')
                                        ? 'Sup. B'
                                        : 'Sup. A');
                                    onUpdateActiveWorkout((prevW) => ({
                                      ...prevW,
                                      exercises: prevW.exercises.map((exItem, i) =>
                                        i === exIdx || i === exIdx + 1
                                          ? { ...exItem, supersetGroup: nextGroup }
                                          : exItem
                                      ),
                                    }));
                                    onToast(`Biserie enlazada en ${nextGroup}: el descanso corre al cerrar el par.`);
                                    setOpenExMenuKey(null);
                                  }}
                                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                                >
                                  <Link2 className="w-3.5 h-3.5 text-[#FCA5A5]" />
                                  Enlazar con siguiente
                                </button>
                              )}

                            <button
                              type="button"
                              onClick={() => {
                                setOpenNoteExKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: !prev[noteKey],
                                }));
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <span className="inline-flex items-center gap-2">
                                <StickyNote className="w-3.5 h-3.5 text-[#FACC15]" />
                                Nota rápida
                              </span>
                              {persistentNote.trim() && (
                                <span className="text-[10px] font-bold text-[#FACC15]">Activa</span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenSetupExKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: !prev[noteKey],
                                }));
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <span className="inline-flex items-center gap-2">
                                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300" />
                                Ajuste de máquina
                              </span>
                              {machineSetupsByEx[ex.id] && (
                                <span className="text-[10px] font-bold text-sky-300">Fijo</span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSwapTargetIdx(exIdx);
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5 text-[#7DD3FC]" />
                              Sustituir ejercicio
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setTrendTarget({ exId: ex.id, exName: ex.name });
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <TrendingUp className="w-3.5 h-3.5 text-[#FACC15]" />
                              Tendencia 1RM
                            </button>

                            {!ex.isCardio && !ex.isBodyweight && (
                              <button
                                type="button"
                                onClick={() => {
                                  const sessionTop1Rm = Math.max(
                                    0,
                                    ...item.sets.map((s) =>
                                      Number(s.weight) > 0 && Number(s.reps) > 0
                                        ? calculateEstimated1RM(Number(s.weight), Number(s.reps))
                                        : 0
                                    )
                                  );
                                  const base1Rm = Math.max(
                                    bestOneRm,
                                    prevBestSetOneRm,
                                    sessionTop1Rm
                                  );
                                  setPercentModalState({
                                    exIdx,
                                    exName: ex.name,
                                    initialOneRmKg: base1Rm > 0 ? base1Rm : rampBaseWeight || 60,
                                  });
                                  setOpenExMenuKey(null);
                                }}
                                className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                              >
                                <Percent className="w-3.5 h-3.5 text-[#7DD3FC]" />
                                Calculadora % 1RM
                              </button>
                            )}

                            {!ex.isCardio && !ex.isBodyweight && (
                              <button
                                type="button"
                                onClick={() => {
                                  const fallbackKg =
                                    rampBaseWeight > 0
                                      ? rampBaseWeight
                                      : bestOneRm > 0
                                      ? Math.round(bestOneRm * 0.75)
                                      : 60;
                                  setWarmupModalState({
                                    title: ex.name,
                                    initialTargetKg: fallbackKg,
                                    isBarbell: isBarbellExercise(ex),
                                  });
                                  setOpenExMenuKey(null);
                                }}
                                className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                              >
                                <Flame className="w-3.5 h-3.5 text-[#F59E0B]" />
                                Aproximación (3–4)
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setOpenTempoExKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: !prev[noteKey],
                                }));
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                            >
                              <span className="inline-flex items-center gap-2">
                                <Timer className="w-3.5 h-3.5 text-[#FCA5A5]" />
                                Tempo
                              </span>
                              <span className="text-[10px] font-bold text-[#94A3B8]">
                                {openTempoExKeys[noteKey] ? 'Visible' : 'Off'}
                              </span>
                            </button>

                            {!ex.isCardio && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateActiveWorkout((prevW) => ({
                                    ...prevW,
                                    exercises: prevW.exercises.map((exItem, i) =>
                                      i === exIdx
                                        ? { ...exItem, unilateral: !exItem.unilateral }
                                        : exItem
                                    ),
                                  }));
                                  setOpenExMenuKey(null);
                                }}
                                className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-[#E2E8F0] hover:bg-[#171B26] font-semibold"
                              >
                                <span>Unilateral (L/R)</span>
                                <span className={`text-[10px] font-bold ${item.unilateral ? 'text-[#D8B4FE]' : 'text-[#94A3B8]'}`}>
                                  {item.unilateral ? 'Sí' : 'No'}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setOpenJointPickerKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: !prev[noteKey],
                                }));
                                setOpenExMenuKey(null);
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#FCD34D] hover:bg-[#171B26] font-semibold"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Molestia articular
                            </button>

                            <div className="my-0.5 border-t border-[#1B1E26]" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenExMenuKey(null);
                                pushWorkoutUndo(`Quitaste ${ex.name}`, activeWorkout.exercises);
                                onUpdateActiveWorkout((prevW) => {
                                  const nextEx = [...prevW.exercises];
                                  nextEx.splice(exIdx, 1);
                                  return { ...prevW, exercises: nextEx };
                                });
                              }}
                              className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-left text-[#FCA5A5] hover:bg-[#EF4444]/15 font-bold"
                            >
                              <span>Quitar ejercicio</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Controles secundarios ahora viven dentro del menú ⋯ para mantener la vista ligera */}

                  {openSetupExKeys[noteKey] && (
                    <div
                      className="mt-2 rounded-xl bg-[#07080B] border border-sky-400/35 p-2.5 flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        maxLength={90}
                        placeholder="Ej: Asiento 4 · Polea baja · Agarre ancho"
                        value={machineSetupsByEx[ex.id] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMachineSetupsByEx((prev) => ({
                            ...prev,
                            [ex.id]: val,
                          }));
                        }}
                        onBlur={(e) => {
                          const next = saveMachineSetupForExercise(
                            user.username,
                            ex.id,
                            e.target.value
                          );
                          setMachineSetupsByEx(next);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.currentTarget.blur();
                            setOpenSetupExKeys((prev) => ({
                              ...prev,
                              [noteKey]: false,
                            }));
                          }
                        }}
                        className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-lg bg-[#0E1118] border border-[#1E2534] text-xs font-semibold text-[#F1F5F9] focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSetupExKeys((prev) => ({
                            ...prev,
                            [noteKey]: false,
                          }))
                        }
                        className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/20 text-sky-200 text-xs font-bold shrink-0"
                      >
                        Listo
                      </button>
                    </div>
                  )}

                  {jointAlert && (
                    <div className="mt-2 rounded-xl bg-[#1A1308] border border-amber-500/45 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                      <span className="text-[#FDE68A] font-bold leading-snug flex-1 min-w-[160px]">
                        ⚠️ Molestia reciente en <strong>{JOINT_META[jointAlert.joint].label}</strong> ({new Date(jointAlert.dateIso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}). Considera bajar carga o cambiar ángulo.
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSwapTargetIdx(exIdx)}
                          className="min-h-[26px] px-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[#FEF08A] font-black"
                        >
                          Alternativa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearJointAlert(jointAlert)}
                          className="min-h-[26px] px-2 rounded-lg bg-[#07080B] border border-[#1B1E26] text-[#94A3B8] font-bold"
                        >
                          Ya bien
                        </button>
                      </div>
                    </div>
                  )}

                  {openJointPickerKeys[noteKey] && (
                    <div className="mt-2 rounded-xl bg-[#07080B] border border-[#1B1E26] px-2.5 py-2 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-[#94A3B8]">
                        ¿Sentiste molestia articular en este ejercicio?
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(MUSCLE_RELATED_JOINTS[ex.muscle] || ['hombro', 'rodilla', 'lumbar']).map(
                          (jId) => {
                            const todayKey = getLocalDateKey();
                            const flaggedToday = jointAlerts.some(
                              (a) =>
                                a.joint === jId &&
                                a.exId === ex.id &&
                                a.dateIso.slice(0, 10) === todayKey
                            );
                            return (
                              <button
                                key={jId}
                                type="button"
                                onClick={() => handleToggleJointAlert(jId, ex.id, ex.name)}
                                className={`min-h-[28px] px-2.5 rounded-lg border text-[10.5px] font-bold ${
                                  flaggedToday
                                    ? 'bg-amber-500/25 border-amber-400 text-[#FEF08A]'
                                    : 'bg-[#101218] border-[#1B1E26] text-[#CBD5E1]'
                                }`}
                              >
                                {JOINT_META[jId].label}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {openTempoExKeys[noteKey] && (
                    <TempoMetronomeBar soundEnabled={restSoundEnabled} />
                  )}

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

                  {/* Franja principal: recomendación clara de peso + detalles plegables */}
                  {(() => {
                    const isGuideOpen = Boolean(openGuideExKeys[noteKey]);
                    const dp = !ex.isCardio
                      ? evaluateDoubleProgression({
                          exercise: ex,
                          targetReps: item.targetReps,
                          prevSets: prevHist?.sets,
                        })
                      : null;
                    const readiness = dp
                      ? evaluateCheckInPrReadiness({
                          checkIn: preCheckIn,
                          energyFallback: energyMap[getLocalDateKey()] || 0,
                          sleepFallback: sleepReadiness.hoursLogged,
                          deloadActive: deloadModeState.active,
                          exerciseJointAffected: Boolean(checkInAdjustment?.affectedJointLabel),
                          affectedJointLabel: checkInAdjustment?.affectedJointLabel,
                        })
                      : null;
                    const plateau = !ex.isCardio
                      ? detectPlateauForExercise(user, item.exId, ex.name, 3)
                      : null;

                    const fmtW = (valKg: number) =>
                      ex.isCardio
                        ? valKg
                        : Math.round(kgToDisplay(valKg, weightUnit) * 2) / 2;

                    const displayPrevBest = prevBestMetric > 0 ? fmtW(prevBestMetric) : 0;
                    const displayPriorPr = priorPrBest > 0 ? fmtW(priorPrBest) : 0;

                    let eyebrow = 'Peso sugerido hoy';
                    let heroValue = '';
                    let accentBorder = 'border-l-[#E62129]';
                    let eyebrowColor = 'text-[#94A3B8]';
                    let heroColor = 'text-[#F8FAFC]';
                    let applyKg: number | null = null;
                    let applyToast = '';
                    const subParts: string[] = [];

                    if (plateau && plateau.suggestedDeloadWeightKg > 0 && !ex.isCardio) {
                      eyebrow =
                        plateau.severity === 'plateau'
                          ? 'Descarga sugerida'
                          : 'Ajuste sugerido';
                      heroValue = `${fmtW(plateau.suggestedDeloadWeightKg)} ${weightUnit}`;
                      accentBorder = 'border-l-amber-400';
                      eyebrowColor = 'text-amber-300/90';
                      heroColor = 'text-amber-200';
                      applyKg = plateau.suggestedDeloadWeightKg;
                      applyToast = `Descarga aplicada (${plateau.suggestedDeloadWeightKg} kg) en series pendientes.`;
                      subParts.push(`Estancamiento (${plateau.stalledSessions} ses.)`);
                      if (displayPrevBest > 0) subParts.push(`Última ${displayPrevBest} ${weightUnit}`);
                    } else if (dp && readiness?.canRaiseLoad && !ex.isCardio) {
                      eyebrow = 'Subir peso hoy';
                      heroValue = `${fmtW(dp.nextWeightKg)} ${weightUnit}`;
                      accentBorder = 'border-l-emerald-400';
                      eyebrowColor = 'text-emerald-300/90';
                      heroColor = 'text-emerald-200';
                      applyKg = dp.nextWeightKg;
                      applyToast = `Carga actualizada a ${dp.nextWeightKg} kg en series pendientes.`;
                      if (displayPrevBest > 0) subParts.push(`Última ${displayPrevBest} ${weightUnit}`);
                      subParts.push('Apto para progresar');
                    } else if (dp && !readiness?.canRaiseLoad && !ex.isCardio) {
                      eyebrow = 'Mantener peso hoy';
                      heroValue = `${fmtW(dp.topWeightKg)} ${weightUnit}`;
                      accentBorder = 'border-l-sky-400';
                      eyebrowColor = 'text-sky-300/90';
                      heroColor = 'text-sky-100';
                      applyKg = dp.topWeightKg;
                      applyToast = `Carga establecida en ${dp.topWeightKg} kg para consolidar.`;
                      if (readiness) subParts.push(readiness.badgeLabel);
                      else if (displayPrevBest > 0) subParts.push(`Última ${displayPrevBest} ${weightUnit}`);
                    } else if (
                      overloadSuggestion.suggestedWeight !== null &&
                      (overloadSuggestion.suggestedWeight > 0 || ex.isBodyweight)
                    ) {
                      eyebrow = ex.isBodyweight ? 'Objetivo hoy' : 'Peso sugerido hoy';
                      heroValue =
                        ex.isBodyweight && overloadSuggestion.suggestedWeight === 0
                          ? 'Peso corporal'
                          : `${fmtW(overloadSuggestion.suggestedWeight)} ${metricUnit}`;
                      accentBorder = 'border-l-[#E62129]';
                      eyebrowColor = 'text-[#FCA5A5]/90';
                      heroColor = 'text-[#F8FAFC]';
                      applyKg = overloadSuggestion.suggestedWeight;
                      applyToast = `Carga sugerida aplicada (${overloadSuggestion.suggestedWeight} ${ex.isCardio ? 'min' : 'kg'}).`;
                      if (displayPrevBest > 0) subParts.push(`Última ${displayPrevBest} ${metricUnit}`);
                      if (sessionHasPrior && displayPriorPr > 0) {
                        subParts.push(`Meta PR > ${displayPriorPr} ${metricUnit}`);
                      }
                    } else if (prevHist) {
                      eyebrow = 'Última sesión';
                      heroValue =
                        displayPrevBest > 0
                          ? `${displayPrevBest} ${metricUnit}`
                          : `${prevHist.sets.length} series`;
                      accentBorder = 'border-l-[#475569]';
                      eyebrowColor = 'text-[#94A3B8]';
                      heroColor = 'text-[#F1F5F9]';
                      if (sessionHasPrior && displayPriorPr > 0) {
                        subParts.push(`Meta PR > ${displayPriorPr} ${metricUnit}`);
                      }
                    } else {
                      eyebrow = '1.ª sesión';
                      heroValue = 'Marca base';
                      accentBorder = 'border-l-[#334155]';
                      eyebrowColor = 'text-[#94A3B8]';
                      heroColor = 'text-[#CBD5E1]';
                      subParts.push('Guardaremos tu base de PR y 1RM');
                    }

                    const pendingWeightsMatch =
                      applyKg !== null &&
                      item.sets.some((s) => !s.done) &&
                      item.sets
                        .filter((s) => !s.done)
                        .every((s) => Number(s.weight) === applyKg);

                    const showApplyButton =
                      applyKg !== null &&
                      (applyKg > 0 || ex.isBodyweight) &&
                      hasUnconfirmedSets &&
                      !pendingWeightsMatch;

                    return (
                      <div className="mt-3 pt-2.5 border-t border-[#1B1E26]/80">
                        <div
                          className={`pl-3 border-l-2 ${accentBorder} flex items-center justify-between gap-3`}
                        >
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[10px] font-bold uppercase tracking-wider leading-none ${eyebrowColor}`}
                            >
                              {eyebrow}
                            </div>
                            <div
                              className={`text-[22px] font-black tracking-tight tabular-nums leading-tight mt-0.5 ${heroColor}`}
                            >
                              {heroValue}
                            </div>
                            {subParts.length > 0 && (
                              <div className="text-[11px] text-[#94A3B8] tabular-nums leading-snug mt-0.5">
                                {subParts.join(' · ')}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {showApplyButton && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const targetW = applyKg!;
                                  onUpdateActiveWorkout((prevW) => ({
                                    ...prevW,
                                    exercises: prevW.exercises.map((exItem, i) =>
                                      i !== exIdx
                                        ? exItem
                                        : {
                                            ...exItem,
                                            sets: exItem.sets.map((s) =>
                                              s.done ? s : { ...s, weight: targetW }
                                            ),
                                          }
                                    ),
                                  }));
                                  onToast(applyToast);
                                }}
                                className="min-h-[34px] px-3 rounded-lg bg-[#E62129]/18 border border-[#E62129]/55 text-[#FEE2E2] hover:bg-[#E62129]/28 text-[11px] font-extrabold whitespace-nowrap transition-colors"
                              >
                                Aplicar
                              </button>
                            )}
                            <button
                              type="button"
                              aria-expanded={isGuideOpen}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenGuideExKeys((prev) => ({
                                  ...prev,
                                  [noteKey]: !prev[noteKey],
                                }));
                              }}
                              className="min-h-[34px] px-2 rounded-lg text-[11px] font-semibold text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center gap-0.5 whitespace-nowrap transition-colors"
                            >
                              <span>{isGuideOpen ? 'Ocultar' : 'Detalles'}</span>
                              {isGuideOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isGuideOpen && (
                          <div className="mt-2.5 px-2.5 pb-2.5 pt-2 rounded-xl bg-[#07080B] border border-[#1B1E26] flex flex-col gap-2">
                            {(!ex.isCardio && (ex.type || relStrength)) && (
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#94A3B8] tabular-nums pb-1.5 border-b border-[#1B1E26]/80">
                                <span>{ex.type}</span>
                                {relStrength && (
                                  <span className="text-[#7DD3FC] font-bold">
                                    · {relStrength.label}
                                    {relStrength.tierLabel ? ` (${relStrength.tierLabel})` : ''}
                                  </span>
                                )}
                                {sessionHasPrior && displayPriorPr > 0 && !cleanWorkoutMode && (
                                  <span className="text-[#FACC15] font-bold">
                                    · Bono PR (+15 XP y +6 {SECONDARY_CURRENCY_ICON})
                                  </span>
                                )}
                              </div>
                            )}

                            {dp && readiness && (
                              <div
                                className={`px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${readiness.bannerClass}`}
                              >
                                <div className="flex-1 min-w-[180px] flex flex-col gap-0.5">
                                  <span className="font-extrabold leading-snug">
                                    {readiness.canRaiseLoad
                                      ? `Apto para subir carga · ${dp.summaryText}`
                                      : `${readiness.badgeLabel} · Tope actual ${fmtW(dp.topWeightKg)} ${weightUnit}`}
                                  </span>
                                  <span className="text-[10.5px] opacity-85 leading-snug">
                                    {readiness.reason}
                                  </span>
                                </div>
                                {hasUnconfirmedSets && readiness.canRaiseLoad && (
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
                                                sets: exItem.sets.map((s) =>
                                                  s.done ? s : { ...s, weight: dp.nextWeightKg }
                                                ),
                                              }
                                        ),
                                      }));
                                      onToast(`Carga actualizada a ${dp.nextWeightKg} kg en series pendientes.`);
                                    }}
                                    className="min-h-[28px] px-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 font-black shrink-0 whitespace-nowrap"
                                  >
                                    Subir a {fmtW(dp.nextWeightKg)} {weightUnit}
                                  </button>
                                )}
                              </div>
                            )}

                            {plateau && (
                              <div
                                className={`px-3 py-2 rounded-xl border flex flex-col gap-0.5 text-[11px] ${
                                  plateau.severity === 'plateau'
                                    ? 'bg-orange-500/12 border-orange-500/45 text-orange-100'
                                    : 'bg-amber-500/10 border-amber-500/35 text-amber-100'
                                }`}
                              >
                                <div className="font-black flex items-center justify-between gap-2 flex-wrap">
                                  <span>
                                    {plateau.severity === 'plateau' ? 'Estancamiento detectado' : 'Atención de progreso'} · {plateau.stalledSessions} sesiones
                                  </span>
                                  {plateau.suggestedDeloadWeightKg > 0 && hasUnconfirmedSets && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const targetDeload = plateau.suggestedDeloadWeightKg;
                                        onUpdateActiveWorkout((prevW) => ({
                                          ...prevW,
                                          exercises: prevW.exercises.map((exItem, i) =>
                                            i !== exIdx
                                              ? exItem
                                              : {
                                                  ...exItem,
                                                  sets: exItem.sets.map((setRow) =>
                                                    setRow.done
                                                      ? setRow
                                                      : { ...setRow, weight: targetDeload }
                                                  ),
                                                }
                                          ),
                                        }));
                                        onToast(
                                          `Descarga aplicada (${targetDeload} kg) en series pendientes.`
                                        );
                                      }}
                                      className="min-h-[28px] px-2.5 rounded-lg bg-amber-500/20 border border-amber-400/55 text-[10px] font-black text-amber-100 hover:bg-amber-500/30 tabular-nums shrink-0"
                                    >
                                      Aplicar descarga {fmtW(plateau.suggestedDeloadWeightKg)} {weightUnit}
                                    </button>
                                  )}
                                </div>
                                <span className="text-[10.5px] opacity-90">
                                  {plateau.recommendation}
                                </span>
                              </div>
                            )}

                            {recentSessions.length > 0 && (
                              <div className="px-2.5 py-2 rounded-xl bg-[#0A0B0F] border border-[#1B1E26] flex flex-col gap-1.5 min-w-0 w-full text-[11px] tabular-nums">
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
                                        className={`px-2 py-0.5 rounded-lg border leading-snug whitespace-nowrap ${
                                          rIdx === 0
                                            ? 'bg-[#E62129]/12 border-[#E62129]/45 text-[#FEE2E2] font-bold'
                                            : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] font-semibold'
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

                            <div className="px-2.5 py-2 rounded-xl bg-[#0A0B0F] border border-[#1B1E26] flex flex-col gap-1">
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
                                  (overloadSuggestion.suggestedWeight > 0 || ex.isBodyweight) &&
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
                                                    return { ...setRow, weight: targetW };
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
                                      className="min-h-[26px] px-2.5 rounded-lg bg-[#101218] border border-[#E62129]/45 text-[11px] font-extrabold text-[#FCA5A5] hover:border-[#E62129] whitespace-nowrap"
                                    >
                                      Aplicar {fmtW(overloadSuggestion.suggestedWeight)}{' '}
                                      {metricUnit}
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
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Utilidades compactas en línea: Ramp up + Discos */}
                  {(showRampUpSection || isBarbellExercise(ex)) && (
                    <div className="mt-2 pt-2 border-t border-[#1B1E26]/60 flex items-center gap-3 flex-wrap">
                      {showRampUpSection && (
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
                          className={`min-h-[30px] px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                            isRampUpOpen
                              ? 'bg-[#F59E0B]/15 text-[#FCD34D]'
                              : 'text-[#FCD34D]/90 hover:bg-[#101218]'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Ramp up{rampUpSets.length > 0 ? ` (${rampUpSets.length})` : ''}
                          </span>
                          <ChevronRight
                            className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                              isRampUpOpen ? 'rotate-90' : ''
                            }`}
                          />
                        </button>
                      )}
                      {isBarbellExercise(ex) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const defaultTarget =
                              rampBaseWeight > 0
                                ? rampBaseWeight
                                : Number(item.sets[0]?.weight) || 60;
                            setPlateModalState({
                              title: ex.name,
                              exId: ex.id,
                              initialTotalKg: Math.max(0, defaultTarget),
                              initialBarKg: barWeightsByEx[ex.id] ?? 20,
                            });
                          }}
                          className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold text-[#C084FC]/90 hover:bg-[#101218] inline-flex items-center gap-1 tabular-nums transition-colors"
                        >
                          <span>
                            Discos · {Math.round(kgToDisplay(rampBaseWeight || Number(item.sets[0]?.weight) || 60, weightUnit) * 2) / 2}{weightUnit}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Contenido desplegable de Ramp up */}
                  {showRampUpSection && (
                    <div className="mt-1 rounded-xl bg-[#07080B] overflow-hidden">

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
                                abajo para calcular al instante tus 2 series de
                                aproximación en pesos redondos (~50% y ~80%).
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const fallbackKg =
                                  rampBaseWeight > 0
                                    ? rampBaseWeight
                                    : bestOneRm > 0
                                    ? Math.round(bestOneRm * 0.75)
                                    : 60;
                                setWarmupModalState({
                                  title: ex.name,
                                  initialTargetKg: fallbackKg,
                                  isBarbell: isBarbellExercise(ex),
                                });
                              }}
                              className="mt-1 min-h-[30px] w-full rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[10.5px] font-black text-[#FDE68A] hover:bg-[#F59E0B]/25 transition-colors inline-flex items-center justify-center gap-1.5"
                            >
                              <Flame className="w-3.5 h-3.5" />
                              Personalizar 3–4 series + discos
                            </button>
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
                      <div className="mt-2 rounded-xl bg-[#07080B] border border-[#E62129]/40 overflow-hidden">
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
                            <span className="text-[11px] font-black uppercase tracking-wide text-[#FCA5A5]">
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
                                  : 'bg-[#E62129]/12 border-[#E62129]/40 text-[#FCA5A5]'
                              }`}
                            >
                              {bilboState.cycleCompleted
                                ? `Ciclo ${bilboState.cycleNumber} ✓`
                                : `Ciclo ${bilboState.cycleNumber} · S.${sessionNum}`}
                            </span>
                            <ChevronRight
                              className={`w-3.5 h-3.5 text-[#FCA5A5] transition-transform duration-200 ${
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
                              <strong className="text-amber-300">+{bilboState.incrementKg} kg</strong>{' '}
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
                                            ? 'bg-[#E62129]/20 border-[#E62129] text-[#FCA5A5]'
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
                                    className="min-h-[32px] px-2.5 rounded-lg bg-[#101218] border border-[#E62129]/45 text-[11px] font-black text-[#FCA5A5] hover:border-[#E62129]"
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
                                          ? 'bg-[#E62129] text-[#F1F5F9] border-[#E62129]'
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
                                  className="af-crimson-btn min-h-[34px] px-3 rounded-lg disabled:opacity-50 text-[#F1F5F9] text-[11px] font-black whitespace-nowrap"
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

                  {/* La calculadora de discos por lado ahora se abre desde el botón compacto Discos de arriba */}

                  <div className="grid grid-cols-[30px_minmax(0,1fr)_minmax(56px,70px)_minmax(52px,66px)_38px] sm:grid-cols-[38px_minmax(0,1fr)_76px_76px_44px] gap-1 sm:gap-1.5 items-center mt-3 text-[11px] font-bold text-[#8A92A2] text-center">
                    <div>Serie</div>
                    <div className="min-w-0 truncate">Anterior</div>
                    <div>
                      {ex.isCardio
                        ? 'Min'
                        : ex.isBodyweight
                        ? 'Lastre'
                        : `Peso ${weightUnit}`}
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
                      const prevDisplayWeight =
                        prevSet && prevSet.weight !== '' && !ex.isCardio
                          ? kgToDisplay(Number(prevSet.weight) || 0, weightUnit)
                          : prevSet?.weight;
                      const prevSetLabel = prevSet
                        ? `${prevDisplayWeight === '' ? '—' : prevDisplayWeight}${
                            prevSet.weight === ''
                              ? ''
                              : ex.isCardio
                              ? 'm'
                              : weightUnit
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
                        s.setType !== 'warmup' &&
                        liveOneRm > 0 &&
                        bestOneRm > 0 &&
                        liveOneRm > bestOneRm;
                      const setTypeMeta = SET_TYPE_META[s.setType || 'effective'];
                      const displayedSetWeight =
                        s.weight === '' || ex.isCardio
                          ? s.weight
                          : kgToDisplay(Number(s.weight) || 0, weightUnit);
                      const leftR =
                        s.repsLeft === '' || s.repsLeft === undefined
                          ? null
                          : Number(s.repsLeft);
                      const rightR =
                        s.repsRight === '' || s.repsRight === undefined
                          ? null
                          : Number(s.repsRight);
                      const unilateralDiff =
                        leftR !== null && rightR !== null
                          ? Math.abs(leftR - rightR)
                          : 0;

                      const isNextPendingSet =
                        !s.done && item.sets.findIndex((st) => !st.done) === sIdx;
                      const setRowKey = `${activeWorkout.startedAt}_${exIdx}_${ex.id}_${sIdx}`;
                      const showSetExtras =
                        isNextPendingSet || Boolean(expandedSetKeys[setRowKey]);
                      const autoLoad = classifySetLoadZone({
                        weightKg: Number(s.weight) || 0,
                        reps: Number(s.reps) || 0,
                        isWarmup: s.setType === 'warmup',
                        isCardio: ex.isCardio,
                        isDone: s.done,
                        isPR: s.isPR,
                        isOneRmPR: s.isOneRmPR,
                        liveOneRm,
                        bestOneRm,
                        prBestKg: prBest,
                        prevMaxWeightKg: prevMaxWeight,
                      });
                      const autoLoadMeta = autoLoad
                        ? EXERCISE_FEELING_META[autoLoad.key]
                        : null;
                      const livePrCue = evaluateLivePrCue({
                        weightKg: Number(s.weight) || 0,
                        reps: Number(s.reps) || 0,
                        isWarmup: s.setType === 'warmup',
                        isCardio: ex.isCardio,
                        isBodyweight: ex.isBodyweight,
                        isDone: s.done,
                        bestOneRm,
                        prBest: priorPrBest,
                        sessionHasPrior,
                      });

                      return (
                        <div
                          key={sIdx}
                          className={`rounded-xl border p-1 transition-colors ${
                            s.done
                              ? s.setType === 'warmup'
                                ? 'bg-[#38BDF8]/10 border-[#38BDF8]/35'
                                : autoLoadMeta
                                ? autoLoadMeta.rowDoneTintClass
                                : 'bg-[#22C55E]/10 border-[#22C55E]/35'
                              : autoLoadMeta
                              ? autoLoadMeta.rowTintClass
                              : isNextPendingSet
                              ? 'bg-[#170E12]/90 border-[#E62129]/65 shadow-[0_0_0_1px_rgba(230,33,41,0.18)]'
                              : 'bg-[#030406]/60 border-transparent'
                          } ${
                            lastCompletedSetKey === `${exIdx}_${ex.id}_${sIdx}` && s.done
                              ? 'af-set-done-flash'
                              : ''
                          }`}
                        >
                          <div className="grid grid-cols-[30px_minmax(0,1fr)_minmax(56px,70px)_minmax(52px,66px)_38px] sm:grid-cols-[38px_minmax(0,1fr)_76px_76px_44px] gap-1 sm:gap-1.5 items-center">
                          <div className="text-center font-extrabold text-xs text-[#FCA5A5] tabular-nums leading-tight">
                            <button
                              type="button"
                              title={`Tipo de serie: ${setTypeMeta.label} (toca para cambiar)`}
                              onClick={() => {
                                const nextType: WorkoutSetType = cycleSetType(s.setType);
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
                                                  ...setRow,
                                                  setType: nextType,
                                                  isPR:
                                                    nextType === 'warmup'
                                                      ? false
                                                      : setRow.isPR,
                                                  isOneRmPR:
                                                    nextType === 'warmup'
                                                      ? false
                                                      : setRow.isOneRmPR,
                                                }
                                          ),
                                        }
                                  ),
                                }));
                              }}
                              className="w-full flex flex-col items-center leading-tight"
                            >
                              <span>{sIdx + 1}</span>
                              {s.setType && s.setType !== 'effective' && (
                                <span
                                  className={`mt-0.5 px-1 rounded border text-[8px] font-black ${setTypeMeta.className}`}
                                >
                                  {setTypeMeta.shortLabel}
                                </span>
                              )}
                            </button>
                            {s.done && s.isPR && s.setType !== 'warmup' && (
                              <span
                                title="PR superado (+15 XP por ejercicio)"
                                className="block text-[9px] font-black text-[#FACC15]"
                              >
                                🔥PR
                              </span>
                            )}
                          </div>
                          <div
                            className={`min-w-0 text-center text-[11px] sm:text-xs tabular-nums leading-tight ${
                              prevSet
                                ? 'text-[#F1F5F9] font-bold'
                                : 'text-[#64748B]'
                            }`}
                          >
                            <div className="truncate">{prevSetLabel}</div>
                            {autoLoad && autoLoadMeta && (
                              <div
                                className={`text-[9.5px] font-black truncate ${autoLoadMeta.badgeTextClass}`}
                              >
                                {autoLoad.label}
                                {autoLoad.pct !== null ? ` · ${autoLoad.pct}%` : ''}
                              </div>
                            )}
                            {livePrCue && (
                              <div
                                className={`text-[9.5px] font-black truncate ${
                                  livePrCue.kind === 'is_pr'
                                    ? 'text-amber-300'
                                    : livePrCue.kind === 'one_rep'
                                    ? 'text-emerald-300'
                                    : 'text-sky-300'
                                }`}
                              >
                                {livePrCue.label}
                              </div>
                            )}
                          </div>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            placeholder="—"
                            value={displayedSetWeight === '' ? '' : displayedSetWeight}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const parsed = parseFloat(raw);
                              const val: number | '' =
                                raw === '' || Number.isNaN(parsed)
                                  ? ''
                                  : ex.isCardio
                                  ? parsed
                                  : displayToKg(parsed, weightUnit);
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
                            className="min-h-[40px] w-full bg-[#07080B] border border-[#1B1E26] rounded-lg px-1 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#E62129]"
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
                            className="min-h-[40px] w-full bg-[#07080B] border border-[#1B1E26] rounded-lg px-1 text-center text-sm font-bold text-[#F1F5F9] placeholder:text-[#475569] tabular-nums focus:outline-none focus:border-[#E62129]"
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
                                const isWarmupSet = targetSet.setType === 'warmup';
                                const beatOneRm =
                                  !isWarmupSet &&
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
                                  !isWarmupSet &&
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

                                if (!isWarmupSet && beatSessionPrBonus) {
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
                                if (guidedSuperset && !showAllExercises) {
                                  const cp = circuitPartner;
                                  onToast(
                                    `↻ Superserie → Siguiente: ${cp.targetName} (Serie ${cp.nextSetNum})`
                                  );
                                  if (autoAdvanceTimerRef.current !== null) {
                                    window.clearTimeout(autoAdvanceTimerRef.current);
                                  }
                                  autoAdvanceTimerRef.current = window.setTimeout(() => {
                                    setActiveSelectedIdx(cp.targetIdx);
                                    setOpenExMenuKey(null);
                                    const nextEl = document.getElementById(
                                      `workout-ex-card-${cp.targetIdx}`
                                    );
                                    nextEl?.scrollIntoView({
                                      behavior: 'smooth',
                                      block: 'nearest',
                                    });
                                    autoAdvanceTimerRef.current = null;
                                  }, 360);
                                }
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

                                const adaptivePlan = computeAdaptiveRestPlan({
                                  exercise: ex,
                                  manualBaseSec: exerciseRestMap[ex.id],
                                  preferredCompoundSec: restCategoryDefaults.compoundSec,
                                  preferredIsolationSec: restCategoryDefaults.isolationSec,
                                  energyDeltaSec: smartRestEnabled ? energyRestInfo.deltaSec : 0,
                                  energyLabel: energyRestInfo.label,
                                  setType: targetSet.setType,
                                  setRir: targetSet.rir,
                                  hasJointAlert: Boolean(checkInAdjustment?.affectedJointLabel),
                                });
                                const customRestSec = smartRestEnabled
                                  ? adaptivePlan.seconds
                                  : adaptivePlan.baseSeconds;
                                if (nextDone && !circuitPartner) {
                                  setLastAdaptiveRestLabel(adaptivePlan.reasonLabel);
                                }
                                return {
                                  ...prevW,
                                  restDuration: nextDone
                                    ? customRestSec
                                    : prevW.restDuration,
                                  restEndAt: nextDone
                                    ? circuitPartner
                                      ? null
                                      : Date.now() + customRestSec * 1000
                                    : prevW.restEndAt,
                                  exercises: nextEx,
                                };
                                }, 'Serie confirmada');

                              if (nextDone) {
                                if (isPR || isOneRmPR) {
                                  triggerHapticPr();
                                } else {
                                  triggerHapticSetDone();
                                }
                                const flashKey = `${exIdx}_${ex.id}_${sIdx}`;
                                setLastCompletedSetKey(flashKey);
                                if (setFlashTimerRef.current !== null) {
                                  window.clearTimeout(setFlashTimerRef.current);
                                }
                                setFlashTimerRef.current = window.setTimeout(() => {
                                  setLastCompletedSetKey((prev) =>
                                    prev === flashKey ? null : prev
                                  );
                                  setFlashTimerRef.current = null;
                                }, 580);
                              }

                              if (nextDone && !circuitPartner && !showAllExercises) {
                                const allSetsDoneNow = item.sets.every((row, idx) =>
                                  idx === sIdx ? true : row.done
                                );
                                if (allSetsDoneNow) {
                                  const totalExCount = activeWorkout.exercises.length;
                                  let nextIdx = -1;
                                  for (let step = 1; step < totalExCount; step++) {
                                    const candIdx = (exIdx + step) % totalExCount;
                                    const candItem = activeWorkout.exercises[candIdx];
                                    if (candItem?.sets.some((row) => !row.done)) {
                                      nextIdx = candIdx;
                                      break;
                                    }
                                  }
                                  if (nextIdx !== -1) {
                                    const nextExObj = getExerciseById(
                                      activeWorkout.exercises[nextIdx].exId,
                                      user
                                    );
                                    const nextExName = nextExObj?.name || 'Siguiente ejercicio';
                                    onToast(`✓ ${ex.name} completado → Siguiente: ${nextExName}`);
                                    if (autoAdvanceTimerRef.current !== null) {
                                      window.clearTimeout(autoAdvanceTimerRef.current);
                                    }
                                    autoAdvanceTimerRef.current = window.setTimeout(() => {
                                      setActiveSelectedIdx(nextIdx);
                                      setOpenExMenuKey(null);
                                      const nextEl = document.getElementById(
                                        `workout-ex-card-${nextIdx}`
                                      );
                                      nextEl?.scrollIntoView({
                                        behavior: 'smooth',
                                        block: 'nearest',
                                      });
                                      autoAdvanceTimerRef.current = null;
                                    }, 450);
                                  } else if (totalExCount > 1) {
                                    onToast(
                                      '🎉 ¡Todos los ejercicios listos! Ya puedes tocar Terminar.'
                                    );
                                  }
                                }
                              }
                            }}
                            className={`min-h-[40px] w-full rounded-lg border text-sm font-black flex items-center justify-center transition-colors ${
                              s.done
                                ? 'bg-[#22C55E] border-[#22C55E] text-[#030406] shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                                : 'bg-[#101218] border-[#1B1E26] text-[#8A92A2]'
                            } ${
                              lastCompletedSetKey === `${exIdx}_${ex.id}_${sIdx}` && s.done
                                ? 'af-set-check-pop'
                                : ''
                            }`}
                          >
                            ✓
                          </button>
                          </div>

                          {/* Extras solo en la serie activa o desplegada */}
                          {showSetExtras && (
                          <>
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
                                          ? 'bg-[#E62129]/12 border-[#E62129]/40 text-[#FCA5A5] hover:border-[#E62129]'
                                          : 'bg-[#101218] border-[#1B1E26] text-[#CBD5E1] hover:border-[#E62129]/45'
                                      }`}
                                    >
                                      {delta > 0 ? `+${delta}` : delta}
                                    </button>
                                  );
                                })}
                                {isBarbellExercise(ex) && (() => {
                                  const prevNumeric =
                                    prevSet &&
                                    prevSet.weight !== '' &&
                                    prevSet.weight !== undefined &&
                                    Number.isFinite(Number(prevSet.weight))
                                      ? Number(prevSet.weight)
                                      : null;
                                  const setTargetKg =
                                    s.weight !== '' && Number.isFinite(Number(s.weight))
                                      ? Number(s.weight)
                                      : prevNumeric ??
                                        lastRecordedWeight ??
                                        overloadSuggestion.suggestedWeight ??
                                        60;
                                  return (
                                    <button
                                      type="button"
                                      aria-label={`Ver discos para serie ${sIdx + 1}`}
                                      onClick={() =>
                                        setPlateModalState({
                                          title: `${ex.name} · Serie ${sIdx + 1}`,
                                          exId: ex.id,
                                          initialTotalKg: Math.max(0, setTargetKg),
                                          initialBarKg: barWeightsByEx[ex.id] ?? 20,
                                          applyTarget: { exIdx, sIdx },
                                        })
                                      }
                                      className="min-h-[24px] px-1.5 rounded-md border bg-[#A855F7]/15 border-[#A855F7]/50 text-[10px] font-black text-[#E9D5FF] hover:border-[#C084FC] transition-colors inline-flex items-center gap-0.5 whitespace-nowrap"
                                    >
                                      <span>🏋️ Discos</span>
                                    </button>
                                  );
                                })()}
                              </div>
                            </div>
                          )}

                          {/* Unilateral Izq/Der inputs when enabled */}
                          {item.unilateral && !ex.isCardio && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pt-1.5 mt-1 border-t border-[#1B1E26]/60">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-black text-[#D8B4FE]">
                                  Izq
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  placeholder="L"
                                  value={s.repsLeft === undefined ? '' : s.repsLeft}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    const valL: number | '' =
                                      raw === '' || Number.isNaN(Number(raw))
                                        ? ''
                                        : Number(raw);
                                    onUpdateActiveWorkout((prevW) => ({
                                      ...prevW,
                                      exercises: prevW.exercises.map((exItem, i) =>
                                        i !== exIdx
                                          ? exItem
                                          : {
                                              ...exItem,
                                              sets: exItem.sets.map((setRow, j) => {
                                                if (j !== sIdx) return setRow;
                                                const rVal = setRow.repsRight;
                                                const synced =
                                                  valL !== '' &&
                                                  rVal !== '' &&
                                                  rVal !== undefined
                                                    ? Math.min(valL, Number(rVal))
                                                    : valL !== ''
                                                    ? valL
                                                    : setRow.reps;
                                                return {
                                                  ...setRow,
                                                  repsLeft: valL,
                                                  reps: synced,
                                                };
                                              }),
                                            }
                                      ),
                                    }));
                                  }}
                                  className="w-12 min-h-[26px] rounded-md bg-[#07080B] border border-[#A855F7]/40 text-center text-[11px] font-bold text-[#F1F5F9] tabular-nums"
                                />
                                <span className="text-[10px] font-black text-[#D8B4FE]">
                                  Der
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  placeholder="R"
                                  value={s.repsRight === undefined ? '' : s.repsRight}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    const valR: number | '' =
                                      raw === '' || Number.isNaN(Number(raw))
                                        ? ''
                                        : Number(raw);
                                    onUpdateActiveWorkout((prevW) => ({
                                      ...prevW,
                                      exercises: prevW.exercises.map((exItem, i) =>
                                        i !== exIdx
                                          ? exItem
                                          : {
                                              ...exItem,
                                              sets: exItem.sets.map((setRow, j) => {
                                                if (j !== sIdx) return setRow;
                                                const lVal = setRow.repsLeft;
                                                const synced =
                                                  lVal !== '' &&
                                                  lVal !== undefined &&
                                                  valR !== ''
                                                    ? Math.min(Number(lVal), valR)
                                                    : valR !== ''
                                                    ? valR
                                                    : setRow.reps;
                                                return {
                                                  ...setRow,
                                                  repsRight: valR,
                                                  reps: synced,
                                                };
                                              }),
                                            }
                                      ),
                                    }));
                                  }}
                                  className="w-12 min-h-[26px] rounded-md bg-[#07080B] border border-[#A855F7]/40 text-center text-[11px] font-bold text-[#F1F5F9] tabular-nums"
                                />
                              </div>
                              {unilateralDiff >= 2 && (
                                <span className="text-[10px] font-bold text-[#FCD34D]">
                                  ⚠️ Desbalance ({leftR} vs {rightR})
                                </span>
                              )}
                            </div>
                          )}

                          {/* Selector rápido RIR 0-5 por serie + repetir / limpiar */}
                          <div className="flex items-center justify-between gap-2 px-1.5 pt-1.5 pb-0.5 mt-1 border-t border-[#1B1E26]/60 flex-wrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span
                                title="Repeticiones en reserva (0 = al fallo, 5 = muy sobrado)"
                                className="text-[10px] font-extrabold text-[#8A92A2] mr-0.5"
                              >
                                RIR
                              </span>
                              {[0, 1, 2, 3, 4, 5].map((rirVal) => {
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
                                        ? (rirVal === 0 || rirVal === 1) &&
                                          sleepReadiness.avoidRirOne
                                          ? 'bg-[#EF4444]/25 border-[#EF4444] text-[#FCA5A5]'
                                          : 'bg-[#E62129] border-[#E62129] text-[#F1F5F9]'
                                        : isSleepSuggested
                                        ? 'bg-[#101218] border-[#FACC15]/45 text-[#E2E8F0] hover:border-[#FACC15]'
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
                                    className="min-h-[24px] px-2 rounded-md bg-[#E62129]/15 border border-[#E62129]/45 hover:border-[#E62129] text-[10px] font-extrabold text-[#FCA5A5] inline-flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <Copy className="w-3 h-3 shrink-0" />
                                    <span>Repetir serie anterior</span>
                                  </button>
                                );
                              }
                              if (sleepReadiness.avoidRirOne && (s.rir === 0 || s.rir === 1)) {
                                return (
                                  <span className="text-[10px] font-bold text-[#FCA5A5]">
                                    Poco sueño: prefiere RIR {sleepReadiness.targetRirLabel}
                                  </span>
                                );
                              }
                              if (s.rir !== undefined && s.rir !== '') {
                                return (
                                  <span className="text-[10px] font-bold text-[#FCA5A5] tabular-nums">
                                    RIR {s.rir}{s.rir === 0 ? ' (Fallo)' : ''}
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
                                <span className="text-[#FCA5A5] font-semibold">
                                  1RM base
                                </span>
                              )}
                            </div>
                          )}
                          </>
                          )}
                          {!showSetExtras && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSetKeys((prev) => ({
                                  ...prev,
                                  [setRowKey]: true,
                                }))
                              }
                              className="w-full px-2 pt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#64748B] hover:text-[#CBD5E1] tabular-nums"
                            >
                              <span>
                                {[
                                  s.rir !== undefined && s.rir !== ''
                                    ? `RIR ${s.rir}`
                                    : null,
                                  !ex.isCardio && liveOneRm > 0
                                    ? `1RM ${liveOneRm} kg`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || 'Ajuste · RIR · 1RM'}
                              </span>
                              <span className="font-bold">Extras ▾</span>
                            </button>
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
                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] hover:border-[#E62129] whitespace-nowrap"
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
                        className="min-h-[38px] px-3 rounded-lg bg-[#E62129]/15 border border-[#E62129]/45 hover:border-[#E62129] text-xs font-extrabold text-[#FCA5A5] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Repetir serie anterior</span>
                      </button>
                    )}
                    {item.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          pushWorkoutUndo(
                            `Quitaste serie ${item.sets.length} de ${ex.name}`,
                            activeWorkout.exercises
                          );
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
                          });
                        }}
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
                          🔁 Siguiente{' '}
                          {supersetSlots[circuitNextHint.targetIdx]?.slotCode
                            ? `(${supersetSlots[circuitNextHint.targetIdx].slotCode})`
                            : 'en grupo'}
                          : {circuitNextHint.targetName} (Serie{' '}
                          {circuitNextHint.nextSetNum})
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    )}
                  </div>
                </article>
              );
            });
            })()}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => openSelector('active')}
          className="af-crimson-btn min-h-[48px] w-full rounded-xl text-[#F1F5F9] text-sm font-bold"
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
                      <Clock className="w-3.5 h-3.5 text-[#FCA5A5]" />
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
                        className="w-full min-h-[42px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-3 text-center text-sm font-black text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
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
                        className="w-full min-h-[42px] bg-[#0A0B0F] border border-[#1B1E26] rounded-xl px-3 text-center text-sm font-black text-[#F1F5F9] tabular-nums focus:outline-none focus:border-[#E62129]"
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
                        className="flex-1 min-h-[32px] rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] text-[11px] font-bold text-[#CBD5E1] tabular-nums"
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
                          className="min-h-[40px] w-full px-3 rounded-xl bg-[#E62129]/15 border border-[#E62129]/55 hover:border-[#E62129] text-xs font-black text-[#FCA5A5]"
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
                    className="af-crimson-btn flex-1 min-h-[44px] px-4 rounded-xl text-[#F1F5F9] text-xs font-black"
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
            className="fixed bottom-[72px] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-lg rounded-2xl bg-[rgba(10,11,15,0.97)] border border-[#E62129]/60 shadow-[0_8px_28px_rgba(0,0,0,0.72)] overflow-hidden"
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
                <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#E62129]/15 border border-[#E62129]/45 flex items-center justify-center shrink-0">
                  <Timer className="w-3.5 h-3.5 text-[#FCA5A5] animate-pulse" />
                </span>
                <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 leading-none">
                  <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8A92A2] whitespace-nowrap">
                    Descanso
                  </span>
                  <span className="text-sm sm:text-base font-black text-[#FCA5A5] tabular-nums font-[family-name:var(--font-mono)] whitespace-nowrap">
                    {restRemaining}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => extendRestSeconds(15)}
                  aria-label="Sumar 15 segundos al descanso"
                  className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#E62129]/40 text-[11px] font-black text-[#F1F5F9] hover:border-[#E62129] active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  +15
                </button>
                <button
                  type="button"
                  onClick={() => extendRestSeconds(30)}
                  aria-label="Sumar 30 segundos al descanso"
                  className="min-h-[32px] px-2 rounded-lg bg-[#101218] border border-[#E62129]/40 text-[11px] font-black text-[#F1F5F9] hover:border-[#E62129] active:scale-95 transition-all tabular-nums whitespace-nowrap"
                >
                  +30
                </button>
                <button
                  type="button"
                  onClick={() => setRestFocusOpen(true)}
                  aria-label="Abrir pantalla de descanso en enfoque"
                  title="Pantalla de descanso en enfoque"
                  className="min-h-[32px] min-w-[32px] px-1.5 rounded-lg bg-[#101218]/80 border border-[#1B1E26] inline-flex items-center justify-center text-[#CBD5E1] hover:text-white shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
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
                  <ArrowUp className="w-3 h-3 text-[#FCA5A5] shrink-0" />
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
                      ? 'bg-[#E62129]/15 border-[#E62129]/45 text-[#FCA5A5]'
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
                className="h-full bg-gradient-to-r from-[#E62129] to-[#FACC15] transition-all duration-300"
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
    const restMsLeftModal =
      activeWorkout && activeWorkout.restEndAt && activeWorkout.restEndAt > now
        ? Math.max(0, activeWorkout.restEndAt - now)
        : 0;
    const restTotalMsModal = Math.max(
      1000,
      ((activeWorkout?.restDuration || 90) as number) * 1000
    );
    const nextPendingTarget = (() => {
      if (!activeWorkout) return { name: null as string | null, preview: null as string | null };
      for (const exItem of activeWorkout.exercises) {
        const pendingIdx = exItem.sets.findIndex((s) => !s.done);
        if (pendingIdx !== -1) {
          const def = getExerciseById(exItem.exId, user);
          const s = exItem.sets[pendingIdx];
          const w = kgToDisplay(Number(s.weight) || 0, weightUnit);
          return {
            name: def?.name || 'Siguiente ejercicio',
            preview: `Serie ${pendingIdx + 1} · ${w} ${weightUnit} × ${s.reps || 0} reps`,
          };
        }
      }
      return { name: null as string | null, preview: null as string | null };
    })();

    return (
      <>
        <RestFocusModal
          open={restFocusOpen && Boolean(activeWorkout)}
          onClose={() => setRestFocusOpen(false)}
          restRemaining={restMsLeftModal > 0 ? formatDuration(restMsLeftModal) : '0:00'}
          restMsLeft={restMsLeftModal}
          restTotalMs={restTotalMsModal}
          nextExerciseName={nextPendingTarget.name}
          nextSetPreview={nextPendingTarget.preview}
          restSoundEnabled={restSoundEnabled}
          onToggleSound={toggleRestSound}
          onExtend={extendRestSeconds}
          onSkip={() =>
            onUpdateActiveWorkout((prev) => ({ ...prev, restEndAt: null }))
          }
        />
        <ExerciseNotesModal
          open={notesModalOpen}
          onClose={() => setNotesModalOpen(false)}
          user={user}
          initialExerciseId={notesInitialExId}
          onSaveNote={(exId, note) => {
            onSaveExerciseNote?.(exId, note);
            onToast(note ? 'Nota guardada.' : 'Nota eliminada.');
          }}
        />
        <SessionShareCardModal
          open={shareSessionPayload !== null}
          onClose={() => setShareSessionPayload(null)}
          session={shareSessionPayload}
          onToast={onToast}
        />
        <PreWorkoutCheckInModal
          open={checkInModalOpen}
          initialCheckIn={preCheckIn}
          initialEquipmentMode={equipmentMode}
          energyFallback={energyMap[getLocalDateKey()] || 0}
          sleepFallback={sleepReadiness.hoursLogged}
          onComplete={(result) => {
            markCheckInSeenForWorkout(activeWorkout?.startedAt);
            handleUpdatePreCheckIn(result);
            setCheckInModalOpen(false);
            onToast('Check-in guardado · Carga y descansos adaptados.');
          }}
          onCompleteAndWarmup={(result) => {
            markCheckInSeenForWorkout(activeWorkout?.startedAt);
            handleUpdatePreCheckIn(result);
            setCheckInModalOpen(false);
            setMobilityModalOpen(true);
          }}
          onSkip={() => {
            markCheckInSeenForWorkout(activeWorkout?.startedAt);
            setCheckInModalOpen(false);
          }}
        />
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
              className="flex-1 min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            />
            <button
              type="button"
              onClick={() => setCustomExOpen(true)}
              className="af-crimson-btn min-h-[44px] px-3.5 rounded-xl text-[#F1F5F9] text-xs font-bold whitespace-nowrap shrink-0"
            >
              + Crear
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {/* Quick-filter bar for muscle groups with live counts */}
            <div className="af-glass-card rounded-xl p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
                  Filtro rápido · Grupo muscular
                </span>
                {(exFilterMuscle !== 'Todos' ||
                  exFilterType !== 'Todos' ||
                  exSearch.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setExSearch('');
                      setExFilterType('Todos');
                      setExFilterMuscle('Todos');
                    }}
                    className="text-[10px] font-bold text-[#FCA5A5] hover:text-white transition-colors"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Filtro rápido por grupo muscular"
                className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              >
                {MUSCLE_FILTERS.map((m) => {
                  const active = exFilterMuscle === m;
                  const count = muscleFilterCounts[m] ?? 0;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setExFilterMuscle(m)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 border transition-colors inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#FACC15]/20 text-[#FEF08A] border-[#FACC15]'
                          : count === 0
                            ? 'bg-[#0B0D14] text-[#64748B] border-[#1B1E26] opacity-60 hover:opacity-90'
                            : 'bg-[#0D1019] text-[#CBD5E1] border-[#1E2636] hover:border-[#FACC15]/45 hover:text-white'
                      }`}
                    >
                      <span>{m}</span>
                      <span
                        className={`px-1 py-0.5 rounded text-[9.5px] leading-none tabular-nums ${
                          active
                            ? 'bg-[#FACC15]/25 text-[#FEF08A]'
                            : 'bg-[#161B28] text-[#94A3B8]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {LOCATION_FILTERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={exFilterType === t}
                  onClick={() => setExFilterType(t)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    exFilterType === t
                      ? 'bg-[#E62129]/20 text-[#FCA5A5] border-[#E62129]'
                      : 'bg-[#101218] text-[#8A92A2] border-[#1B1E26] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <EquipmentModeBar
              mode={equipmentMode}
              onChangeMode={handleChangeEquipmentMode}
              compact
            />
          </div>

          <div className="flex flex-col gap-2 max-h-[48vh] overflow-y-auto pr-1">
            {filteredExercises.length === 0 ? (
              <div className="text-center py-6 space-y-2.5">
                <p className="text-sm text-[#8A92A2]">
                  No se encontraron ejercicios con los filtros actuales. Usa &quot;+ Crear&quot; para añadir uno personalizado.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setExSearch('');
                    setExFilterType('Todos');
                    setExFilterMuscle('Todos');
                  }}
                  className="min-h-[34px] px-3.5 rounded-lg border border-[#FACC15]/50 bg-[#FACC15]/12 text-[11px] font-bold text-[#FEF08A] hover:bg-[#FACC15]/20 transition-colors"
                >
                  Mostrar todos ({allExercises.length})
                </button>
              </div>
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
                        <span className="text-[#FCA5A5] font-semibold">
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
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#E62129]/12 border border-[#E62129]/45 text-[#FCA5A5] hover:border-[#E62129]"
                      >
                        <PlayCircle className="w-4 h-4" />
                      </button>
                      {selectorMode !== 'catalog' && (
                        <button
                          type="button"
                          aria-label={`Seleccionar ${ex.name}`}
                          onClick={() => handlePickExercise(ex)}
                          className="af-crimson-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F1F5F9] font-black"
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
                className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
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
                className="w-4 h-4 accent-[#E62129]"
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
                className="w-full bg-[#07080B] border border-[#1B1E26] rounded-xl p-3 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveCustom}
              className="af-crimson-btn min-h-[46px] w-full rounded-xl text-[#F1F5F9] text-sm font-bold"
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
          {tutorialEx && (() => {
            const guide = getExerciseTechniqueGuide(tutorialEx);
            return (
              <>
                <ExerciseSvg
                  muscle={tutorialEx.muscle}
                  exercise={tutorialEx}
                />
                <div className="text-xs text-[#8A92A2] tabular-nums">
                  <span className="text-[#FCA5A5] font-bold">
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
                <div className="bg-[#07080B] border border-[#1B1E26] rounded-xl p-3">
                  <div className="text-[11px] font-black uppercase tracking-wide text-[#7DD3FC]">
                    🧍 Postura y agarre inicial
                  </div>
                  <p className="text-xs text-[#E2E8F0] mt-1 leading-relaxed">
                    {guide.setup}
                  </p>
                </div>
                <div className="bg-[#07080B] border border-[#1B1E26] rounded-xl p-3">
                  <div className="text-[11px] font-black uppercase tracking-wide text-[#FACC15]">
                    ⚡ Claves de ejecución
                  </div>
                  <p className="text-xs text-[#F1F5F9] mt-1 leading-relaxed">
                    {guide.execution}
                  </p>
                  {tutorialEx.cues && (
                    <p className="text-[11px] text-[#94A3B8] mt-1.5 pt-1.5 border-t border-[#1B1E26] leading-relaxed">
                      Tip rápido: {tutorialEx.cues}
                    </p>
                  )}
                </div>
                <div className="bg-[#07080B] border border-[#1B1E26] rounded-xl p-3">
                  <div className="text-[11px] font-black uppercase tracking-wide text-[#FCA5A5]">
                    💨 Respiración y bracing
                  </div>
                  <p className="text-xs text-[#E2E8F0] mt-1 leading-relaxed">
                    {guide.breathing}
                  </p>
                </div>
                <div className="bg-rose-950/25 border border-rose-500/30 rounded-xl p-3">
                  <div className="text-[11px] font-black uppercase tracking-wide text-rose-300">
                    ⚠️ Errores comunes a evitar
                  </div>
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {guide.mistakes.map((err, i) => (
                      <li key={i} className="text-xs text-rose-100/90 leading-snug flex gap-1.5">
                        <span className="text-rose-400 font-black shrink-0">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => setTutorialExId(null)}
                  className="min-h-[44px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-sm font-bold text-[#F1F5F9]"
                >
                  Cerrar
                </button>
              </>
            );
          })()}
        </Modal>

        {/* Non-invasive Post-Workout Toast Feedback */}
        <PostWorkoutToastCard
          summary={summaryInfo}
          history={user.history}
          username={user.username}
          weightUnit={weightUnit}
          bodyWeightKg={user.profileSetup?.weightKg}
          onClose={() => setSummaryInfo(null)}
          onOpenBodega={onOpenBodega}
          onFeelingsChanged={() => setFeelingsVersion((v) => v + 1)}
          onOpenShareModal={
            summaryInfo
              ? () => {
                  const mins = Math.max(
                    1,
                    Math.round((summaryInfo.durationMs || 0) / 60000)
                  );
                  const volVal = Math.round(
                    kgToDisplay(summaryInfo.totalVolume || 0, weightUnit)
                  );
                  setShareSessionPayload({
                    title: summaryInfo.workoutName || 'Entrenamiento completado',
                    dateLabel: new Date().toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }),
                    athleteName: user.username,
                    subtitle: summaryInfo.completionFeedback?.focusTag,
                    volumeLabel: `${volVal.toLocaleString('es-ES')} ${weightUnit}`,
                    setsCount: summaryInfo.completedSets,
                    durationLabel: `${mins} min`,
                    prCount:
                      summaryInfo.prCount + (summaryInfo.oneRmRecordCount || 0),
                    streakCount: summaryInfo.streakCount,
                  });
                }
              : undefined
          }
        />

        {/* Quick Método Bilbo Config & Cycle Overview Modal */}
        <Modal
          open={bilboQuickModalOpen}
          title="⚡ Método Bilbo · Press Banca"
          onClose={() => setBilboQuickModalOpen(false)}
        >
          {(() => {
            const cycleEntries = getBilboCycleEntries(bilboState);
            const halfStart = computeBilboStartWeight(
              bilboState.rmKg,
              bilboState.roundingStepKg
            );
            return (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#E62129]/40 bg-[#11080B] p-3 flex items-center justify-between gap-2 tabular-nums">
                  <div>
                    <div className="text-[10px] font-black uppercase text-[#FCA5A5]">
                      Ciclo {bilboState.cycleNumber} · Siguiente serie
                    </div>
                    <div className="text-xl font-black text-white mt-0.5">
                      {bilboState.currentWeightKg} kg{' '}
                      <span className="text-xs font-bold text-slate-400">
                        (base 50% RM: {halfStart} kg)
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-[#101521] border border-[#1E2636] text-[11px] font-black text-[#FACC15]">
                    RM {bilboState.rmKg} kg
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#1B2230] bg-[#080B11] p-2.5">
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      1RM actual (kg)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={bilboRmInput}
                        onChange={(e) => setBilboRmInput(e.target.value)}
                        className="w-full min-h-[36px] rounded-lg bg-[#030508] border border-[#1E2636] px-2.5 text-xs font-black text-white tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = validatePositiveBilboNumber(bilboRmInput);
                          if (!parsed) {
                            setBilboError('Ingresa un RM válido en kg.');
                            return;
                          }
                          const updated = updateBilboRm(bilboState, parsed, true);
                          if (updated) {
                            commitBilboState(updated);
                            setBilboError(null);
                          }
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#E62129] text-white text-[11px] font-black shrink-0"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1B2230] bg-[#080B11] p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Salto por sesión
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {BILBO_INCREMENT_PRESETS.map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          onClick={() => {
                            const updated = updateBilboIncrement(bilboState, inc);
                            if (updated) commitBilboState(updated);
                          }}
                          className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-black tabular-nums ${
                            bilboState.incrementKg === inc
                              ? 'bg-[#E62129] border-[#E62129] text-white'
                              : 'bg-[#030508] border-[#1E2636] text-slate-300'
                          }`}
                        >
                          +{inc}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {cycleEntries.length > 0 && (
                  <div className="rounded-xl border border-[#1B2230] bg-[#07090F] p-2.5 space-y-1">
                    <div className="text-[10px] font-black uppercase text-slate-400">
                      Últimas sesiones del ciclo ({cycleEntries.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5 tabular-nums">
                      {cycleEntries.slice(-4).map((ent) => (
                        <span
                          key={ent.id}
                          className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-[#0F141F] border border-[#1E2636] text-slate-200"
                        >
                          S.{ent.sessionNumber}: {ent.weightKg}kg × {ent.reps} (1RM {ent.estimated1RmKg})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {bilboError && (
                  <p className="text-xs font-bold text-rose-400">{bilboError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const nextRm = validatePositiveBilboNumber(bilboRmInput) || bilboState.rmKg;
                      const res = startNewBilboCycle(bilboState, nextRm);
                      if (res.ok) {
                        commitBilboState(res.state);
                        setBilboError(null);
                      } else {
                        setBilboError(res.error);
                      }
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-[#180B0E] border border-[#E62129]/45 text-xs font-black text-[#FCA5A5]"
                  >
                    ↻ Nuevo Ciclo (50% RM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBilboQuickModalOpen(false)}
                    className="min-h-[38px] px-4 rounded-xl bg-[#111520] border border-[#1E2636] text-xs font-bold text-slate-200"
                  >
                    Listo
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>

        {/* 1RM Trend Chart Modal */}
        <OneRmTrendModal
          open={trendTarget !== null}
          onClose={() => setTrendTarget(null)}
          user={user}
          exId={trendTarget?.exId ?? null}
          exName={trendTarget?.exName ?? ''}
          unit={weightUnit}
        />

        {/* Quick Plate Calculator Modal (from any barbell set or 1RM %) */}
        <PlateCalculatorModal
          open={plateModalState !== null}
          onClose={() => setPlateModalState(null)}
          title={plateModalState?.title || 'Calculadora de Discos'}
          initialTotalKg={plateModalState?.initialTotalKg ?? 60}
          initialBarKg={plateModalState?.initialBarKg ?? 20}
          unit={weightUnit}
          onBarChangeKg={
            plateModalState?.exId
              ? (nextBarKg) => {
                  const targetExId = plateModalState.exId!;
                  const updated = saveBarWeightForExercise(
                    user.username,
                    targetExId,
                    nextBarKg
                  );
                  setBarWeightsByEx(updated);
                }
              : undefined
          }
          onApplyWeightKg={
            plateModalState?.applyTarget && activeWorkout
              ? (loadedKg) => {
                  const target = plateModalState.applyTarget!;
                  onUpdateActiveWorkout((prevW) => ({
                    ...prevW,
                    exercises: prevW.exercises.map((exItem, i) =>
                      i !== target.exIdx
                        ? exItem
                        : {
                            ...exItem,
                            sets: exItem.sets.map((setRow, j) =>
                              j !== target.sIdx ? setRow : { ...setRow, weight: loadedKg }
                            ),
                          }
                    ),
                  }));
                  const dispVal =
                    Math.round(kgToDisplay(loadedKg, weightUnit) * 10) / 10;
                  onToast(
                    `🏋️ Serie ${target.sIdx + 1} ajustada a ${dispVal} ${weightUnit}`
                  );
                }
              : undefined
          }
        />

        {undoActionState && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[80] max-w-[calc(100vw-24px)] rounded-xl bg-[#0F131D] border border-[#E62129]/60 shadow-[0_10px_28px_rgba(0,0,0,0.55)] px-3.5 py-2 flex items-center gap-3"
          >
            <span className="text-xs font-semibold text-[#F1F5F9] truncate max-w-[200px] sm:max-w-[280px]">
              {undoActionState.label}
            </span>
            <button
              type="button"
              onClick={() => {
                const snap = undoActionState.snapshot;
                setUndoActionState(null);
                if (undoTimerRef.current !== null) {
                  window.clearTimeout(undoTimerRef.current);
                  undoTimerRef.current = null;
                }
                onUpdateActiveWorkout((prevW) => ({
                  ...prevW,
                  exercises: snap,
                }));
              }}
              className="min-h-[30px] px-2.5 rounded-lg bg-[#E62129] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Deshacer</span>
            </button>
          </div>
        )}

        {/* Customizable Warm-up Generator Modal (3-4 steps + plates per side) */}
        <WarmupGeneratorModal
          open={warmupModalState !== null}
          onClose={() => setWarmupModalState(null)}
          title={warmupModalState?.title || 'Ejercicio'}
          initialTargetKg={warmupModalState?.initialTargetKg ?? 60}
          isBarbell={warmupModalState?.isBarbell ?? false}
          weightUnit={weightUnit}
        />

        <WarriorCardModal
          open={warriorCardOpen}
          onClose={() => setWarriorCardOpen(false)}
          user={user}
          weightUnit={weightUnit}
          titleRefreshKey={titleVersion}
          onToast={onToast}
        />

        <HiitTimerModal
          open={hiitModalOpen}
          onClose={() => setHiitModalOpen(false)}
        />

        <BoxingBellModal
          open={bellModalOpen}
          onClose={() => setBellModalOpen(false)}
        />

        <MobilityWarmupModal
          open={mobilityModalOpen}
          muscles={
            activeWorkout
              ? Array.from(
                  new Set(
                    activeWorkout.exercises
                      .map((it) => getExerciseById(it.exId, user)?.muscle)
                      .filter((m): m is ExerciseMuscle => Boolean(m))
                  )
                )
              : []
          }
          routineName={activeWorkout?.name}
          onClose={() => setMobilityModalOpen(false)}
          onComplete={() => onToast('Movilidad completada. ¡Buen entrenamiento!')}
        />

        <WeeklySundaySummaryModal
          open={mondayRecapOpen}
          user={user}
          onClose={() => setMondayRecapOpen(false)}
        />

        <RoutineShareCardModal
          routine={shareRoutinePng}
          user={user}
          onClose={() => setShareRoutinePng(null)}
          onToast={onToast}
        />

        <DuplicateRoutineVariantModal
          routine={variantRoutine}
          author={user.username}
          onDuplicate={(newRoutine) => {
            onSaveRoutine(newRoutine);
            onToast(`Variante creada: "${newRoutine.name}"`);
          }}
          onClose={() => setVariantRoutine(null)}
        />

        <MonthlyShareCardModal
          open={monthlyShareOpen}
          user={user}
          weightUnit={weightUnit}
          onClose={() => setMonthlyShareOpen(false)}
          onToast={onToast}
        />

        <OneRmPercentModal
          open={percentModalState !== null}
          exerciseName={percentModalState?.exName || ''}
          initialOneRmKg={percentModalState?.initialOneRmKg || 60}
          weightUnit={weightUnit}
          onClose={() => setPercentModalState(null)}
          onApplyWeightKg={(kg) => {
            if (!percentModalState) return;
            const targetIdx = percentModalState.exIdx;
            onUpdateActiveWorkout((prevW) => ({
              ...prevW,
              exercises: prevW.exercises.map((exItem, i) =>
                i !== targetIdx
                  ? exItem
                  : {
                      ...exItem,
                      sets: exItem.sets.map((s) =>
                        s.done ? s : { ...s, weight: kg }
                      ),
                    }
              ),
            }));
            onToast(
              `Aplicado ${Math.round(kgToDisplay(kg, weightUnit) * 2) / 2} ${weightUnit} en series pendientes.`
            );
          }}
        />

        <ReorderExercisesModal
          open={activeReorderOpen && activeWorkout !== null}
          title="Reordenar entreno"
          items={(activeWorkout?.exercises || []).map((it) => ({
            exId: it.exId,
            exName: it.exName,
            detail: `${it.sets.length} series${
              it.sets.every((s) => s.done) ? ' · Completado' : ''
            }`,
          }))}
          user={user}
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
          onClose={() => setActiveReorderOpen(false)}
        />

        {/* Smart Substitution Modal (active workout) */}
        <Modal
          open={swapTargetIdx !== null && activeWorkout !== null}
          title="Sustituir ejercicio ocupado"
          onClose={() => setSwapTargetIdx(null)}
        >
          {(() => {
            const item =
              swapTargetIdx !== null && activeWorkout
                ? activeWorkout.exercises[swapTargetIdx]
                : null;
            const targetDef = item ? getExerciseById(item.exId, user) : null;
            const subs = targetDef
              ? equipmentMode !== 'normal'
                ? suggestEquipmentSubstitutes(targetDef, allExercises, equipmentMode, 4)
                : getExerciseSubstitutions(targetDef, allExercises, 4)
              : [];
            return (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs text-[#8A92A2]">
                  Alternativas para <strong className="text-[#F1F5F9]">{targetDef?.name || 'este ejercicio'}</strong> ({targetDef?.muscle}):
                </p>
                {subs.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => {
                      if (swapTargetIdx === null) return;
                      const baseline = getGlobalExerciseBaseline(user, alt.id, {
                        exName: alt.name,
                        isCardio: alt.isCardio,
                        isBodyweight: alt.isBodyweight,
                      });
                      const savedNote = user.exerciseNotes?.[alt.id] || '';
                      onUpdateActiveWorkout(
                        (prevW) => ({
                          ...prevW,
                          exercises: prevW.exercises.map((it, idx) =>
                            idx !== swapTargetIdx
                              ? it
                              : {
                                  ...it,
                                  exId: alt.id,
                                  exName: alt.name,
                                  notes: savedNote || undefined,
                                  baselinePr: baseline.bestPr,
                                  baselineHasPrior: baseline.hasPriorRecord,
                                }
                          ),
                        }),
                        `Cambiado a ${alt.name}`
                      );
                      setSwapTargetIdx(null);
                    }}
                    className="w-full text-left rounded-xl bg-[#07080B] border border-[#1B1E26] hover:border-[#38BDF8]/60 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#F1F5F9] truncate">
                        {alt.name}
                      </div>
                      <div className="text-[10.5px] text-[#8A92A2]">
                        {alt.type} · {alt.subTag}
                      </div>
                    </div>
                    <ArrowLeftRight className="w-4 h-4 text-[#7DD3FC] shrink-0" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const idx = swapTargetIdx;
                    setSwapTargetIdx(null);
                    if (idx !== null) openSelector('replace', idx);
                  }}
                  className="min-h-[38px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#FCA5A5]"
                >
                  Buscar en catálogo completo
                </button>
              </div>
            );
          })()}
        </Modal>

        {/* Share Routine Code Modal */}
        <Modal
          open={shareModalState !== null}
          title="Compartir rutina con código"
          onClose={() => setShareModalState(null)}
        >
          {shareModalState && (
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="text-xs text-[#94A3B8]">
                Comparte este código para importar <strong className="text-[#F1F5F9]">{shareModalState.routineName}</strong>:
              </p>
              <div className="px-6 py-3 rounded-2xl bg-[#07080B] border border-[#FACC15]/55 text-2xl font-black tracking-[0.25em] text-[#FACC15]">
                {shareModalState.code}
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareModalState.code);
                    setShareCopied(true);
                    onToast('Código copiado.');
                  } catch {
                    onToast(`Código: ${shareModalState.code}`);
                  }
                }}
                className="af-gold-btn min-h-[40px] px-5 rounded-xl text-xs font-black inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{shareCopied ? '¡Copiado!' : 'Copiar código'}</span>
              </button>
            </div>
          )}
        </Modal>

        {/* Import Routine Code Modal */}
        <Modal
          open={importModalOpen}
          title="Importar rutina por código"
          onClose={() => setImportModalOpen(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setImportBusy(true);
              setImportError(null);
              const res = await fetchSharedRoutineByCode(importCodeInput);
              setImportBusy(false);
              if (!res.ok) {
                setImportError(res.error);
                return;
              }
              onSaveRoutine({
                id: `r_imp_${Date.now()}`,
                name: res.routine.name,
                published: false,
                author: res.routine.author || 'Atleta',
                likes: 0,
                exercises: res.routine.exercises,
                folderId: activeFolderId || undefined,
              });
              setImportModalOpen(false);
              setImportCodeInput('');
              onToast(`Rutina "${res.routine.name}" importada.`);
            }}
            className="flex flex-col gap-3"
          >
            <input
              type="text"
              value={importCodeInput}
              onChange={(e) =>
                setImportCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))
              }
              placeholder="Ej: K8M2P"
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-4 text-center text-base font-black tracking-[0.2em] text-[#F1F5F9] uppercase focus:outline-none focus:border-[#38BDF8]"
            />
            {importError && (
              <p className="text-xs font-semibold text-[#FCA5A5] text-center">
                {importError}
              </p>
            )}
            <button
              type="submit"
              disabled={importBusy || importCodeInput.trim().length < 4}
              className="af-crimson-btn min-h-[42px] rounded-xl text-xs font-black text-white disabled:opacity-45"
            >
              {importBusy ? 'Buscando...' : 'Importar rutina'}
            </button>
          </form>
        </Modal>
      </>
    );
  }

  const idleStreak = computeDailyStreakSummary(user);
  const idleStreakAdvantage = getStreakCombatAdvantage(user);
  const idleQuickRecords = getGlobalDisplayRecords(user).slice(0, 3);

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
    <div className="flex flex-col gap-6 af-tab-enter">
      {/* Recordatorio suave de rutina a medias */}
      {activeWorkout && activeWorkout.pausedForLater && pausedSessionSummary && (
        <section className="af-glass-card rounded-2xl border border-[#F59E0B]/55 bg-gradient-to-br from-[#141007] to-[#0A0B0F] p-4 flex flex-col gap-2.5">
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
              className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-[#E62129]/50 text-[#FCA5A5] text-xs font-extrabold"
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

      <TodayRoutineShortcutCard
        user={user}
        routines={routines}
        onStartRoutineWorkout={onStartRoutineWorkout}
        onAssignRoutineToDay={handleToggleRoutineDay}
        onScrollToRoutines={() => {
          const el = document.getElementById('my-routines-section');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onCreateRoutineForDay={(dayId) => openBuilder(undefined, undefined, dayId)}
      />

      <DeloadBannerCard
        suggested={deloadInfo.needed}
        reason={deloadInfo.reason}
        recommendation={deloadInfo.recommendation}
        state={deloadModeState}
        onActivate={handleActivateDeload}
        onDeactivate={handleDeactivateDeload}
      />

      <MondayWeeklyRecapTrigger
        user={user}
        onOpen={() => setMondayRecapOpen(true)}
      />

      <section className="af-card-hero rounded-2xl p-3.5 sm:p-5 flex flex-col gap-3">
        {/* Top Row: Title + Streak Impulse Pill */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex flex-col gap-0.5">
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FB7185]">
              CENTRO DE ENTRENAMIENTO ·
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-[#FFF7ED] tracking-tight leading-tight drop-shadow-[0_2px_10px_rgba(249,115,22,0.28)]">
              Forja tu Fuerza
            </h2>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-[linear-gradient(180deg,rgba(68,36,14,0.92)_0%,rgba(32,18,10,0.96)_100%)] border border-[#F59E0B]/65 text-[11px] font-extrabold text-[#FDE68A] tabular-nums shadow-[0_0_16px_rgba(245,158,11,0.26),inset_0_1px_0_rgba(254,240,138,0.28)] shrink-0">
            <Flame className="w-3.5 h-3.5 text-[#FB923C] shrink-0 drop-shadow-[0_0_6px_rgba(249,115,22,0.85)]" />
            <span>
              Racha: {idleStreak.currentStreak}{' '}
              {idleStreak.currentStreak === 1 ? 'día' : 'días'}
              {idleStreak.pausedOnSunday ? ' (dom.)' : ''}
              {idleStreakAdvantage.bonusLabel
                ? ` · ${idleStreakAdvantage.bonusLabel}`
                : ''}
            </span>
          </div>
        </div>

        {/* Reward Sub-pill */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-[linear-gradient(90deg,rgba(88,24,26,0.78)_0%,rgba(44,18,22,0.86)_100%)] border border-[#F87171]/40 text-[10.5px] sm:text-[11px] font-bold text-[#FECACA] tabular-nums shadow-[inset_0_1px_0_rgba(255,220,220,0.14)]">
            <Gift className="w-3 h-3 text-[#FCA5A5] shrink-0" />
            <span>1 Cofre al cerrar sesión · Sumá 20kg = 1 XP + 6h Modo Furia</span>
          </span>
          {furyRemainingMs > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 bg-[#E62129]/22 border border-[#FB7185]/55 text-[10.5px] font-extrabold text-[#FFE4E6] tabular-nums shadow-[0_0_12px_rgba(230,33,41,0.3)]">
              <Flame className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span>
                Furia +{FURY_MODE_ATK_BONUS_PCT}% · {formatFuryCountdown(furyRemainingMs)}
              </span>
            </span>
          )}
        </div>

        {/* Flagship Fire/Lightning CTA: ENTRENAMIENTO LIBRE */}
        <button
          type="button"
          onClick={onStartFreeWorkout}
          className="af-fire-cta af-cta-sheen w-full min-h-[60px] rounded-xl px-4 py-2.5 flex flex-col items-center justify-center gap-0.5 text-center"
        >
          {/* Decorative inline SVG electric flame arcs (pure code, zero external assets) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            viewBox="0 0 400 72"
            preserveAspectRatio="none"
          >
            <path
              d="M4 54 L26 38 L18 30 L52 14 L42 26 L78 12"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M396 18 L368 34 L378 44 L342 60 L352 46 L318 62"
              fill="none"
              stroke="#FDBA74"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base font-black tracking-wide uppercase text-white drop-shadow-[0_0_10px_rgba(255,240,180,0.45)]">
            <Play className="w-4 h-4 fill-current text-[#FEF08A]" />
            <span>ENTRENAMIENTO LIBRE</span>
          </span>
          <span className="text-[10px] sm:text-[10.5px] font-bold tracking-wider uppercase text-[#FED7AA]/95">
            ¡INICIAR SESIÓN DE FUERZA LIBRE! (1 XP + Modo Furia)
          </span>
        </button>

        {/* Atajo Método Bilbo (Banca) — Forge Strip */}
        {(() => {
          const startW = Math.max(1, bilboState.rmKg * 0.5);
          const span = Math.max(1, bilboState.rmKg - startW);
          const bilboPct = bilboState.cycleCompleted
            ? 100
            : Math.max(
                6,
                Math.min(
                  100,
                  Math.round(((bilboState.currentWeightKg - startW) / span) * 100)
                )
              );
          const ratioPct = Math.min(
            100,
            Math.max(0, Math.round((bilboState.currentWeightKg / Math.max(1, bilboState.rmKg)) * 100))
          );
          return (
            <div className="af-forge-strip rounded-xl px-3 py-2.5 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[radial-gradient(circle,rgba(250,204,21,0.28)_0%,rgba(153,27,27,0.42)_70%,transparent_100%)] border border-[#F59E0B]/55 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(249,115,22,0.36)]">
                <Dumbbell className="w-6 h-6 text-[#FDE047] -rotate-12 drop-shadow-[0_0_8px_rgba(250,204,21,0.75)]" />
              </div>

              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-wider text-[#FDBA74] drop-shadow-[0_0_8px_rgba(251,146,60,0.45)]">
                      ⚡ ATAJO MÉTODO BILBO (BANCA)
                    </div>
                    <div className="text-xs sm:text-[13px] font-extrabold text-[#FFF7ED] tabular-nums mt-0.5 leading-snug">
                      Ciclo {bilboState.cycleNumber} · Obj. {bilboState.currentWeightKg} kg{' '}
                      <span className="text-[#CBD5E1] font-semibold">
                        (1RM {bilboState.rmKg} kg)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBilboRmInput(String(bilboState.rmKg));
                      setBilboError(null);
                      setBilboQuickModalOpen(true);
                    }}
                    className="af-gold-btn min-h-[30px] px-2.5 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap shrink-0"
                  >
                    <span>Ajustar RM</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="af-progress-bar h-2 flex-1">
                    <div
                      className="af-progress-fill"
                      style={{
                        width: `${bilboPct}%`,
                        color: bilboState.cycleCompleted ? '#22C55E' : '#FACC15',
                        background: bilboState.cycleCompleted
                          ? 'linear-gradient(90deg,#16A34A,#4ADE80)'
                          : 'linear-gradient(90deg,#EA580C,#F97316,#FACC15,#FEF08A)',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#FDE68A] tabular-nums whitespace-nowrap shrink-0">
                    {bilboState.currentWeightKg} / {bilboState.rmKg} kg ({ratioPct}%)
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tus marcas / 1RM (Récords Personales) — 3-col medal cards */}
        <div className="rounded-xl bg-[linear-gradient(180deg,rgba(26,20,18,0.88)_0%,rgba(14,12,16,0.94)_100%)] border border-[#F59E0B]/30 px-3 py-2.5 flex flex-col gap-2 shadow-[inset_0_1px_0_rgba(254,240,138,0.08)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#FACC15]">
              <Trophy className="w-3.5 h-3.5 shrink-0 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]" />
              <span>TUS MARCAS / 1RM (RÉCORDS PERSONALES)</span>
            </div>
          </div>

          {idleQuickRecords.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 tabular-nums">
              {idleQuickRecords.map((rec, idx) => {
                const cardTone =
                  idx === 0
                    ? 'bg-[radial-gradient(circle_at_85%_50%,rgba(250,204,21,0.22),transparent_60%),linear-gradient(180deg,rgba(46,35,20,0.94)_0%,rgba(22,17,12,0.96)_100%)] border-[#FACC15]/55'
                    : idx === 1
                    ? 'bg-[radial-gradient(circle_at_85%_50%,rgba(203,213,225,0.2),transparent_60%),linear-gradient(180deg,rgba(32,38,52,0.94)_0%,rgba(16,19,28,0.96)_100%)] border-slate-300/45'
                    : 'bg-[radial-gradient(circle_at_85%_50%,rgba(217,119,6,0.24),transparent_60%),linear-gradient(180deg,rgba(46,28,18,0.94)_0%,rgba(22,14,12,0.96)_100%)] border-amber-500/50';
                const medalBadge =
                  idx === 0
                    ? 'bg-[#FACC15]/25 border-[#FACC15]/85 text-[#FEF08A] shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                    : idx === 1
                    ? 'bg-slate-200/20 border-slate-200/70 text-slate-100 shadow-[0_0_10px_rgba(226,232,240,0.3)]'
                    : 'bg-amber-500/22 border-amber-400/75 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.35)]';
                return (
                  <button
                    key={rec.key}
                    type="button"
                    onClick={() => {
                      if (!rec.isCardio) {
                        setTrendTarget({ exId: rec.key, exName: rec.name });
                      }
                    }}
                    title="Ver curva de 1RM (90 días)"
                    className={`rounded-xl border px-2 py-2 min-w-0 flex items-center gap-1.5 sm:gap-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] ${cardTone}`}
                  >
                    <span
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shrink-0 ${medalBadge}`}
                    >
                      <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </span>
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-[#E2E8F0] leading-tight line-clamp-2 break-words">
                        {rec.name}
                      </span>
                      <span className="text-[10.5px] sm:text-xs font-black text-[#FFFFFF] leading-tight whitespace-nowrap drop-shadow-[0_0_6px_rgba(250,204,21,0.28)]">
                        {rec.oneRm > 0
                          ? `${Math.round(kgToDisplay(rec.oneRm, weightUnit))} ${weightUnit} 1RM`
                          : rec.isCardio
                          ? `${rec.pr} min`
                          : `${rec.isBodyweight ? rec.pr : kgToDisplay(rec.pr, weightUnit)} ${rec.isBodyweight ? 'reps' : weightUnit}`}
                      </span>
                      {!rec.isCardio && !rec.isBodyweight && rec.oneRm > 0 && (() => {
                        const rel = computeRelativeStrength(
                          rec.oneRm,
                          user.profileSetup?.weightKg,
                          rec.name
                        );
                        return rel ? (
                          <span className="text-[9px] font-bold text-[#7DD3FC] leading-tight">
                            {rel.label}
                          </span>
                        ) : null;
                      })()}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-[#94A3B8]">
              Registra tu primera serie para fijar tu 1RM y comparativas.
            </span>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onNavigateToCharacter}
              className="af-chip-btn text-[10px] font-bold inline-flex items-center gap-1 rounded-lg px-2 py-0.5 whitespace-nowrap !text-[#FDE68A]"
            >
              <span>↗ Ver historial completo de PRs</span>
            </button>
          </div>
        </div>

        {/* Calculadora de 1RM y Porcentajes en los básicos */}
        <OneRmCalculatorCard
          user={user}
          weightUnit={weightUnit}
          onOpenPlateCalc={(weightKg, label) =>
            setPlateModalState({
              title: label ? `Discos · ${label}` : 'Calculadora de Discos',
              initialTotalKg: weightKg,
              initialBarKg: 20,
            })
          }
        />

        {/* Metas personales de 1RM en los básicos */}
        <OneRmGoalsCard
          user={user}
          weightUnit={weightUnit}
          onToast={onToast}
        />

        {/* Rangos de Gimnasio por Volumen Total y Fuerza por Ejercicio */}
        <GymRanksCard user={user} weightUnit={weightUnit} />

        {/* Recomendación pre-entreno de hidratación y energía + acceso rápido HIIT */}
        <HydrationFuelTip
          phase="pre"
          bodyWeightKg={user.profileSetup?.weightKg}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setWarriorCardOpen(true)}
            className="min-h-[42px] w-full rounded-xl bg-gradient-to-r from-[#1A1228] via-[#24121E] to-[#1A1812] border border-amber-400/45 text-amber-100 text-xs font-black inline-flex items-center justify-center gap-2 hover:border-amber-300 transition-colors"
          >
            <span>🪪 Tarjeta PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setHiitModalOpen(true)}
            className="min-h-[42px] w-full rounded-xl bg-gradient-to-r from-[#1E1410] to-[#121622] border border-rose-400/45 text-rose-100 text-xs font-black inline-flex items-center justify-center gap-2 hover:border-rose-300 transition-colors"
          >
            <Timer className="w-4 h-4 text-amber-300" />
            <span>HIIT / Tabata</span>
          </button>
          <button
            type="button"
            onClick={() => setBellModalOpen(true)}
            className="min-h-[42px] w-full rounded-xl bg-gradient-to-r from-[#1B1016] to-[#101826] border border-sky-400/45 text-sky-100 text-xs font-black inline-flex items-center justify-center gap-2 hover:border-sky-300 transition-colors"
          >
            <Bell className="w-4 h-4 text-rose-300" />
            <span>Campana / Enfoque</span>
          </button>
        </div>

        <GymBossRaidCard
          user={user}
          weightUnit={weightUnit}
          onToast={onToast}
          onRaidStateChanged={() => setRaidVersion((v) => v + 1)}
        />

        <GymTitlesCard
          user={user}
          refreshKey={raidVersion}
          onTitleChange={() => setTitleVersion((v) => v + 1)}
          onToast={onToast}
        />

        {/* Misiones del Día — 3 compact glowing columns */}
        {(() => {
          const completedMissions = dailyMissionsSnapshot.missions.filter(
            (m) => m.completed
          ).length;
          const totalMissions = dailyMissionsSnapshot.missions.length;
          const activeCount = Math.max(0, totalMissions - completedMissions);
          return (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-[#F1F5F9]">
                  🎯 MISIONES DEL DÍA
                </span>
                <button
                  type="button"
                  onClick={() => setMissionsExpanded((prev) => !prev)}
                  className="text-[10px] font-bold text-[#CBD5E1] hover:text-[#FACC15] px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span className="tabular-nums">
                    {activeCount > 0 ? `${activeCount} ACTIVAS` : `${completedMissions}/${totalMissions} LISTAS`} · Recompensas Especiales
                  </span>
                </button>
              </div>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-1.5 sm:gap-2">
                {(() => {
                  let closestIdx = -1;
                  let bestRatio = -1;
                  dailyMissionsSnapshot.missions.forEach((cand, cIdx) => {
                    if (cand.completed) return;
                    const ratio = cand.target > 0 ? cand.progress / cand.target : 0;
                    if (ratio > bestRatio) {
                      bestRatio = ratio;
                      closestIdx = cIdx;
                    }
                  });
                  return dailyMissionsSnapshot.missions.map((m, idx) => {
                    const isClosest = !m.completed && idx === closestIdx;
                    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                    const missionTheme = m.completed
                      ? 'bg-[linear-gradient(180deg,rgba(16,58,38,0.62)_0%,rgba(8,22,18,0.92)_100%)] border-emerald-400/65 shadow-[0_0_16px_rgba(34,197,94,0.22)]'
                      : isClosest
                      ? 'bg-[linear-gradient(180deg,rgba(56,42,22,0.78)_0%,rgba(22,16,12,0.94)_100%)] border-[#FACC15]/75 shadow-[0_0_16px_rgba(250,204,21,0.2)]'
                      : idx === 0
                      ? 'bg-[linear-gradient(180deg,rgba(46,34,76,0.72)_0%,rgba(16,14,28,0.94)_100%)] border-violet-400/50 shadow-[0_0_14px_rgba(139,92,246,0.16)]'
                      : idx === 1
                      ? 'bg-[linear-gradient(180deg,rgba(22,52,72,0.74)_0%,rgba(11,20,30,0.94)_100%)] border-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.16)]'
                      : 'bg-[linear-gradient(180deg,rgba(56,42,22,0.72)_0%,rgba(22,16,12,0.94)_100%)] border-amber-400/50 shadow-[0_0_14px_rgba(245,158,11,0.16)]';
                    const barGrad = m.completed
                      ? 'linear-gradient(90deg,#16A34A,#4ADE80)'
                      : idx === 0
                      ? 'linear-gradient(90deg,#7C3AED,#C084FC)'
                      : idx === 1
                      ? 'linear-gradient(90deg,#0284C7,#38BDF8)'
                      : 'linear-gradient(90deg,#EA580C,#FACC15)';
                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl border px-2 sm:px-2.5 py-2 min-w-0 flex flex-col justify-between gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${missionTheme}`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="text-[10px] sm:text-[10.5px] font-extrabold text-[#F8FAFC] leading-tight break-words">
                            {m.title}
                          </div>
                          {isClosest && (
                            <span className="shrink-0 px-1 py-0.5 rounded bg-[#FACC15]/20 border border-[#FACC15]/55 text-[8.5px] font-black text-[#FDE047] uppercase leading-none">
                              Cerca
                            </span>
                          )}
                        </div>
                      <div className="flex items-center gap-1.5">
                        <div className="af-progress-bar h-1.5 flex-1">
                          <div
                            className="af-progress-fill"
                            style={{
                              width: `${pct}%`,
                              color: m.completed ? '#34D399' : idx === 0 ? '#A78BFA' : idx === 1 ? '#38BDF8' : '#FACC15',
                              background: barGrad,
                            }}
                          />
                        </div>
                        <span
                          className={`text-[9.5px] font-black tabular-nums shrink-0 ${
                            m.completed ? 'text-emerald-300' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {m.progress}/{m.target}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[9px] text-[#CBD5E1] tabular-nums leading-tight">
                        <span className="truncate font-semibold">
                          +{m.rewardSecondary} {SECONDARY_CURRENCY_ICON} · +{m.rewardXp} XP · 🪙{m.rewardCoins}
                        </span>
                        <span
                          className={`shrink-0 font-bold ${
                            m.completed ? 'text-emerald-300' : 'text-[#94A3B8]'
                          }`}
                        >
                          {m.completed ? '✓' : missionsExpanded ? 'Activa' : 'Hoy'}
                        </span>
                      </div>
                    </div>
                  );
                });
                })()}
              </div>
            </div>
          );
        })()}

        {/* Action pair: Rutina Automática (Golden Lightning) + Crear Rutina */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setAiFolderId(activeFolder ? activeFolder.id : '');
              setAiOpen(true);
            }}
            className="af-lightning-gold-btn min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span className="text-[#FACC15]">⚡</span>
            <span>Rutina Automática</span>
          </button>
          <button
            type="button"
            onClick={() => openBuilder()}
            className="af-energy-btn min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap !border-[#E62129]/45 !bg-[linear-gradient(180deg,rgba(54,24,28,0.92)_0%,rgba(24,14,18,0.96)_100%)]"
          >
            <span>✏️ Crear Rutina</span>
          </button>
        </div>

        {/* Full-width Catálogo de Ejercicios */}
        <button
          type="button"
          onClick={() => openSelector('catalog')}
          className="af-catalog-row min-h-[42px] w-full px-3.5 rounded-xl text-xs sm:text-[13px] font-bold text-[#F1F5F9] flex items-center justify-between gap-2 whitespace-nowrap"
        >
          <span className="truncate flex items-center gap-2">
            <span>📚</span>
            <span>Catálogo de Ejercicios ({allExercises.length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-[#1C2130] border border-[#F59E0B]/40 text-[10px] font-black text-[#FDE68A] tabular-nums">
              +{allExercises.length}
            </span>
            <ChevronRight className="w-4 h-4 text-[#FACC15]" />
          </span>
        </button>
      </section>

      {/* Collapsible Section 1: Hoy */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={hoySectionOpen}
          onClick={() => setHoySectionOpen((v) => !v)}
          className="w-full rounded-2xl af-card px-4 py-3 flex items-center justify-between gap-2 text-left"
        >
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold af-primary-text">Hoy</h3>
            <p className="text-[11px] af-muted-text truncate">
              Check-in, volumen semanal, equipo, pasos, sueño y racha
            </p>
          </div>
          {hoySectionOpen ? (
            <ChevronUp className="w-4 h-4 af-muted-text shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 af-muted-text shrink-0" />
          )}
        </button>

        {hoySectionOpen && (
          <div className="flex flex-col gap-4">
            <PreWorkoutCheckInCard
              checkIn={preCheckIn}
              energyFallback={energyMap[getLocalDateKey()] || 0}
              sleepFallback={sleepReadiness.hoursLogged}
              onUpdate={handleUpdatePreCheckIn}
              onOpenWizard={() => setCheckInModalOpen(true)}
            />

            <WeeklyVolumeGoalCard user={user} onToast={onToast} />

            <EquipmentModeBar
              mode={equipmentMode}
              onChangeMode={handleChangeEquipmentMode}
            />

            {user.history && user.history.length > 0 && (() => {
              const lastSession = user.history[user.history.length - 1];
              if (!lastSession || !lastSession.exercises || lastSession.exercises.length === 0) {
                return null;
              }
              return (
                <div className="flex items-center justify-between gap-3 rounded-2xl af-card px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Último entreno
                    </div>
                    <div className="text-xs font-extrabold af-primary-text truncate">
                      {lastSession.name} · {lastSession.exercises.length} ej. · {Math.round(lastSession.volume || 0)} kg
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartFreeWorkout();
                      onUpdateActiveWorkout((prev) => ({
                        ...prev,
                        name: lastSession.name || 'Entrenamiento repetido',
                        exercises: lastSession.exercises.map((ex) => ({
                          exId: ex.exId,
                          exName: ex.exName,
                          targetReps: ex.targetReps || '8-12',
                          notes: ex.notes,
                          supersetGroup: ex.supersetGroup,
                          unilateral: ex.unilateral,
                          baselinePr: ex.baselinePr,
                          baselineHasPrior: ex.baselineHasPrior,
                          sets: (ex.sets || []).map((s) => ({
                            weight: s.weight,
                            reps: s.reps,
                            rir: s.rir,
                            setType: s.setType,
                            repsLeft: s.repsLeft,
                            repsRight: s.repsRight,
                            done: false,
                            isPR: false,
                            isOneRmPR: false,
                          })),
                        })),
                      }));
                      onToast(`↻ Repitiendo "${lastSession.name}" con tus últimos pesos.`);
                    }}
                    className="min-h-[36px] px-3 rounded-xl af-control-surface text-xs font-bold shrink-0"
                  >
                    Repetir último
                  </button>
                </div>
              );
            })()}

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

            <StreakShieldCard user={user} onToast={onToast} />
          </div>
        )}
      </div>

      {/* Collapsible Section 2: Progreso */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={progresoSectionOpen}
          onClick={() => setProgresoSectionOpen((v) => !v)}
          className="w-full rounded-2xl af-card px-4 py-3 flex items-center justify-between gap-2 text-left"
        >
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold af-primary-text">Progreso</h3>
            <p className="text-[11px] af-muted-text truncate">
              Músculos, historial, comparador entre fechas, tendencia y logros
            </p>
          </div>
          {progresoSectionOpen ? (
            <ChevronUp className="w-4 h-4 af-muted-text shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 af-muted-text shrink-0" />
          )}
        </button>

        {progresoSectionOpen && (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setMonthlyShareOpen(true)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl af-card text-xs font-bold af-primary-text flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Download className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">Tarjeta mensual descargable (PNG)</span>
              </span>
              <span className="text-[10.5px] font-bold af-muted-text shrink-0">
                Compartir
              </span>
            </button>

            {exercisePlateaus.length > 0 && (
              <div className="rounded-2xl af-card border border-orange-500/40 px-3.5 py-3 flex flex-col gap-2">
                <button
                  type="button"
                  aria-expanded={plateausExpanded}
                  onClick={() => setPlateausExpanded((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-orange-400">
                      Estancamientos detectados ({exercisePlateaus.length})
                    </div>
                    <p className="text-[10.5px] af-muted-text truncate">
                      {exercisePlateaus[0].exName}: {exercisePlateaus[0].stalledSessions} sesiones sin superar marca
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-orange-400 shrink-0 transition-transform duration-200 ${
                      plateausExpanded ? 'rotate-90' : ''
                    }`}
                  />
                </button>

                {plateausExpanded && (
                  <div className="flex flex-col gap-2 pt-1.5 border-t af-divider">
                    {exercisePlateaus.map((pl) => (
                      <div
                        key={`${pl.exId}-${pl.exName}`}
                        className="rounded-xl af-subsurface px-3 py-2 flex flex-col gap-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11.5px] font-bold af-primary-text truncate">
                              {pl.exName}
                            </div>
                            <div className="text-[10px] text-orange-400 tabular-nums">
                              {pl.stalledSessions} sesiones sin subir · Pico:{' '}
                              {pl.lastBestWeightKg > 0
                                ? `${kgToDisplay(pl.lastBestWeightKg, weightUnit)} ${weightUnit} × ${pl.lastBestReps}`
                                : `${pl.lastBestReps} reps`}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setTrendTarget({ exId: pl.exId, exName: pl.exName })
                            }
                            className="min-h-[26px] px-2 rounded-lg af-control-surface text-[10px] font-bold shrink-0"
                          >
                            Ver curva
                          </button>
                        </div>
                        <p className="text-[10.5px] af-muted-text leading-snug">
                          {pl.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <MuscleFatigueHeatmap user={user} />

            <MuscleBalanceCard user={user} />

            <ExerciseCompareCard user={user} weightUnit={weightUnit} />

            <HistoryFilterPanel
              user={user}
              weightUnit={weightUnit}
              onShareHistoryEntry={(entry) => {
                const mins = Math.max(1, Math.round((entry.durationMs || 0) / 60000));
                const volVal = Math.round(kgToDisplay(entry.volume || 0, weightUnit));
                let prs = 0;
                for (const ex of entry.exercises || []) {
                  for (const s of ex.sets || []) {
                    if (s.done && (s.isPR || s.isOneRmPR)) prs += 1;
                  }
                }
                const dt = new Date(entry.date);
                const dateLabel = Number.isNaN(dt.getTime())
                  ? entry.date
                  : dt.toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
                setShareSessionPayload({
                  title: entry.name || 'Entrenamiento',
                  dateLabel,
                  athleteName: user.username,
                  volumeLabel: `${volVal.toLocaleString('es-ES')} ${weightUnit}`,
                  setsCount: entry.sets,
                  durationLabel: `${mins} min`,
                  prCount: prs,
                  streakCount: idleStreak.currentStreak,
                });
              }}
            />

            <ProgressComparisonCard user={user} weightUnit={weightUnit} />

            <ConsistencyHeatmapCard user={user} weightUnit={weightUnit} />

            <SleepPerformanceTrendCard
              user={user}
              energyMap={energyMap}
              onSetTodayEnergy={handleSetTodayEnergy}
            />

            <RealLifeStrengthCard user={user} weightUnit={weightUnit} />

            <SessionFeelingsCard
              username={user.username}
              weightUnit={weightUnit}
              refreshKey={feelingsVersion}
            />

            <AchievementsPanel user={user} onToast={onToast} />
          </div>
        )}
      </div>

      {/* Collapsible Section 3: Herramientas */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={herramientasSectionOpen}
          onClick={() => setHerramientasSectionOpen((v) => !v)}
          className="w-full rounded-2xl af-card px-4 py-3 flex items-center justify-between gap-2 text-left"
        >
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold af-primary-text">Herramientas</h3>
            <p className="text-[11px] af-muted-text truncate">
              Notas por ejercicio, mesociclos y copia de seguridad rápida
            </p>
          </div>
          {herramientasSectionOpen ? (
            <ChevronUp className="w-4 h-4 af-muted-text shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 af-muted-text shrink-0" />
          )}
        </button>

        {herramientasSectionOpen && (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              onClick={() => {
                setNotesInitialExId(null);
                setNotesModalOpen(true);
              }}
              className="w-full min-h-[42px] px-3.5 rounded-2xl af-card text-xs font-bold af-primary-text flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-amber-400" />
                Notas por ejercicio
              </span>
              <ChevronRight className="w-4 h-4 af-muted-text" />
            </button>

            <MesocyclePanel
              user={user}
              onMesocycleChange={() => setMesoVersion((v) => v + 1)}
            />

            <QuickBackupCard
              user={user}
              activeWorkout={activeWorkout}
              onRestoreBackup={onRestoreBackup}
              onToast={onToast}
            />
          </div>
        )}
      </div>

      <section id="my-routines-section" className="flex flex-col gap-3.5">
        {activeFolder ? (
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveFolderId(null)}
                  className="af-energy-btn min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Carpetas</span>
                </button>
                <div className="min-w-0 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#FACC15] shrink-0" />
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
                  className="af-energy-btn min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#FACC15]" />
                  <span>Editar / Rutinas</span>
                </button>
                <button
                  type="button"
                  onClick={() => openBuilder(undefined, activeFolder.id)}
                  className="af-gold-btn min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva rutina</span>
                </button>
                <button
                  type="button"
                  aria-label={`Eliminar carpeta ${activeFolder.name}`}
                  onClick={() => setConfirmDeleteFolderId(activeFolder.id)}
                  className="af-icon-btn min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl !text-[#FCA5A5] !border-[#EF4444]/45"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wide text-[#F8FAFC] flex items-center gap-2">
                <span>📁</span>
                <span>MIS RUTINAS ({routines.length})</span>
              </h3>
              <span className="text-xs text-[#94A3B8]">
                Organiza por carpetas o entrena en 1 toque
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openCreateFolderModal}
                className="af-energy-btn min-h-[36px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap !border-[#E62129]/55 !bg-[linear-gradient(180deg,rgba(56,22,26,0.92)_0%,rgba(24,13,17,0.96)_100%)]"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#FCA5A5]" />
                <span>+ Nueva carpeta</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setImportCodeInput('');
                  setImportModalOpen(true);
                }}
                className="af-chip-btn min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#7DD3FC]" />
                <span>Importar código</span>
              </button>
              <button
                type="button"
                onClick={toggleWeightUnit}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-black tabular-nums ${
                  weightUnit === 'lb'
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8]/55 text-[#7DD3FC]'
                    : 'bg-[#0B0E15] border-[#1E2534] text-[#CBD5E1]'
                }`}
              >
                {weightUnit.toUpperCase()}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'fav', label: 'Favoritas' },
                  { id: '30', label: '≤30 min' },
                  { id: '45', label: '45 min' },
                  { id: '60', label: '60+ min' },
                ] as const
              ).map((opt) => {
                const active = routineDurationFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRoutineDurationFilter(opt.id)}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E62129]/20 border-[#E62129]/65 text-[#FDE047]'
                        : 'bg-[#0B0E15] border-[#1E2534] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {opt.id === 'fav' && (
                      <Star className={`w-3 h-3 ${active ? 'fill-current' : ''}`} />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!activeFolder && folders.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {folders.map((folder) => {
              const inside = routines.filter((r) => r.folderId === folder.id);
              const storyId = user.storyRoutineId || user.routines[0]?.id;
              const quickTarget =
                inside.find((r) => r.id === storyId) || inside[0] || null;
              const previewNames = inside
                .slice(0, 4)
                .map((r) => r.name)
                .join(' · ');
              return (
                <div
                  key={folder.id}
                  className="af-card af-card-interactive rounded-2xl px-3.5 py-3 flex items-center gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(folder.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[linear-gradient(180deg,rgba(48,24,28,0.9)_0%,rgba(20,14,18,0.95)_100%)] border border-[#E62129]/45 flex items-center justify-center text-[#FCA5A5] shrink-0 shadow-[0_0_12px_rgba(230,33,41,0.18)]">
                      <Folder className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="text-[14px] sm:text-[15px] font-extrabold text-[#F8FAFC] leading-snug break-words">
                          {folder.name}
                        </span>
                        <span className="text-[11px] font-bold text-[#FCA5A5] tabular-nums shrink-0">
                          ({inside.length} {inside.length === 1 ? 'rutina' : 'rutinas'})
                        </span>
                      </div>
                      <p className="text-[11px] text-[#94A3B8] leading-snug line-clamp-1 mt-0.5 tabular-nums">
                        {inside.length > 0
                          ? `${previewNames}${inside.length > 4 ? ` +${inside.length - 4}` : ''}`
                          : 'Vacía · Toca para agregar'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {quickTarget && (
                      <button
                        type="button"
                        aria-label={`Entrenar ${quickTarget.name} en 1 toque`}
                        title={`Entrenar ${quickTarget.name}`}
                        onClick={() => onStartRoutineWorkout(quickTarget.id)}
                        className="af-fire-btn-sm af-cta-sheen min-h-[38px] px-3.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Entrenar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Editar carpeta ${folder.name}`}
                      onClick={() => openEditFolderModal(folder)}
                      className="af-icon-btn min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Abrir menú de ${folder.name}`}
                      onClick={() => setActiveFolderId(folder.id)}
                      className="af-icon-btn min-h-[34px] min-w-[30px] rounded-full flex items-center justify-center shrink-0"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {visibleRoutines.length === 0 ? (
          <div className="bg-[#0B0E15] border border-[#1E2534] rounded-2xl p-6 text-center flex flex-col items-center gap-3">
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
                  className="min-h-[40px] px-4 rounded-xl bg-[#111622] border border-[#1F2737] hover:border-[#334155] text-xs font-bold text-[#F1F5F9]"
                >
                  Agregar rutinas existentes
                </button>
                <button
                  type="button"
                  onClick={() => openBuilder(undefined, activeFolder.id)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#161C2A] border border-[#2A354C] hover:border-[#E62129]/60 text-xs font-bold text-[#F1F5F9]"
                >
                  + Crear nueva rutina aquí
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 af-stagger-grid">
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
              const normalizedDays = normalizeAssignedDays(r.assignedDays);
              const daysLabel = formatAssignedDaysLabel(normalizedDays);
              const todayWeekday = new Date().getDay();
              const isAssignedToday = normalizedDays.includes(todayWeekday);
              const isDayPickerOpen = openDayPickerRoutineId === r.id;

              return (
                <article
                  key={r.id}
                  className="af-card af-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-base font-extrabold text-[#F8FAFC] leading-snug break-words">
                            {r.name}
                          </h4>
                          <button
                            type="button"
                            aria-label={
                              favoriteSet.has(r.id)
                                ? `Quitar ${r.name} de favoritas`
                                : `Marcar ${r.name} como favorita`
                            }
                            onClick={() => {
                              const next = toggleFavoriteRoutineId(user.username, r.id);
                              setFavoriteRoutineIds(next);
                            }}
                            className={`min-h-[28px] min-w-[28px] rounded-md inline-flex items-center justify-center transition-colors ${
                              favoriteSet.has(r.id)
                                ? 'text-amber-300'
                                : 'text-[#64748B] hover:text-amber-200'
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                favoriteSet.has(r.id) ? 'fill-current' : ''
                              }`}
                            />
                          </button>
                          {daysLabel && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-black whitespace-nowrap ${
                                isAssignedToday
                                  ? 'bg-[#E62129]/20 border-[#E62129]/60 text-[#FDE047]'
                                  : 'bg-[#101218] border-[#1E2534] text-[#CBD5E1]'
                              }`}
                            >
                              <CalendarDays className="w-3 h-3 shrink-0" />
                              <span>{isAssignedToday ? `Hoy · ${daysLabel}` : daysLabel}</span>
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8A92A2] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-[#CBD5E1] font-semibold">
                            {r.exercises.length}{' '}
                            {r.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                            {totalRoutineSets > 0 ? ` · ${totalRoutineSets} series` : ''}
                          </span>
                          <span>·</span>
                          <span className="text-slate-300 font-semibold">
                            ~{estimateRoutineMinutes(r, (id) => getExerciseById(id, user))} min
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
                        className="af-energy-btn min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Entrenar</span>
                      </button>
                    </div>

                    {muscleSetsList.length > 0 && (
                      <div className="mt-2 text-[11px] text-[#94A3B8] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-bold text-[#64748B]">Series:</span>
                        {muscleSetsList.map(([muscle, count]) => (
                          <span key={muscle} className="font-semibold text-[#CBD5E1]">
                            {muscle} <strong className="text-[#FCA5A5]">{count}</strong>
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
                            <span className="text-[#FCA5A5] font-bold tabular-nums shrink-0">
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
                            className="px-2 py-1 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] text-[11px] font-bold text-[#FCA5A5] tabular-nums"
                          >
                            {isExpanded ? 'Ver menos' : `+${hiddenCount} más`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isDayPickerOpen && (
                    <div className="rounded-xl bg-[#07080B] border border-[#1E2534] p-2.5 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-[#CBD5E1]">
                          Asignar días a esta rutina
                        </span>
                        {normalizedDays.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onSaveRoutine({ ...r, assignedDays: undefined })
                            }
                            className="text-[10px] font-bold text-[#FCA5A5]"
                          >
                            Quitar días
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {WEEKDAY_OPTIONS.map((opt) => {
                          const active = normalizedDays.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleToggleRoutineDay(r.id, opt.id)}
                              className={`min-h-[30px] rounded-lg border text-[10px] font-black transition-colors ${
                                active
                                  ? 'bg-[#E62129] border-[#E62129] text-[#FFFFFF]'
                                  : 'bg-[#101218] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                              }`}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#1E2534]">
                    <button
                      type="button"
                      onClick={() => openBuilder(r)}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      data-active={isDayPickerOpen || normalizedDays.length > 0 ? 'true' : 'false'}
                      onClick={() =>
                        setOpenDayPickerRoutineId((prev) =>
                          prev === r.id ? null : r.id
                        )
                      }
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <CalendarDays className="w-3 h-3 text-[#FACC15]" />
                      <span>Días</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveRoutineId(r.id)}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <FolderInput className="w-3 h-3 text-[#FCA5A5]" />
                      <span>Carpeta</span>
                    </button>
                    <button
                      type="button"
                      data-active={isStoryRoutine ? 'true' : 'false'}
                      onClick={() => onSetStoryRoutine(r.id)}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <span>{isStoryRoutine ? '⭐ Historia' : 'Historia'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePublishRoutine(r.id)}
                      className={`${
                        r.published ? 'af-crimson-btn' : 'af-chip-btn'
                      } min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold`}
                    >
                      <span>{r.published ? '🌐 Pública' : 'Publicar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareRoutinePng(r)}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3 text-amber-300" />
                      <span>Ficha</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVariantRoutine(r)}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3 text-emerald-300" />
                      <span>Variante</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await shareRoutineByCode(r, user.username);
                        if (res.ok) {
                          setShareCopied(false);
                          setShareModalState({ routineName: r.name, code: res.code });
                        } else {
                          onToast(res.error);
                        }
                      }}
                      className="af-chip-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3 h-3 text-[#7DD3FC]" />
                      <span>Código</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar ${r.name}`}
                      onClick={() => setConfirmDeleteRoutineId(r.id)}
                      className="af-icon-btn min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg !text-[#FCA5A5] !border-[#EF4444]/45 ml-auto"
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
        onMachineSetupChanged={setMachineSetupsByEx}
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
              className="w-4 h-4 accent-[#E62129]"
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
            className="af-crimson-btn min-h-[46px] w-full rounded-xl text-[#F1F5F9] text-sm font-bold"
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
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm font-bold text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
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
                  className="text-[11px] font-bold text-[#FCA5A5]"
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
                          ? 'bg-[#180B0E] border-[#E62129]/60 text-[#F1F5F9]'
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
                            ? 'bg-[#E62129] border-[#E62129] text-[#F1F5F9]'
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
            className="af-crimson-btn min-h-[44px] w-full rounded-xl text-[#F1F5F9] text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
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
                    ? 'bg-[#180B0E] border-[#E62129]/60 text-[#F1F5F9]'
                    : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9]'
                }`}
              >
                <span>Sin carpeta (Lista principal)</span>
                {(!targetRoutine.folderId || !folderIdsSet.has(targetRoutine.folderId)) && (
                  <Check className="w-4 h-4 text-[#FCA5A5]" />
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
                        ? 'bg-[#180B0E] border-[#E62129]/60 text-[#F1F5F9]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#F1F5F9] hover:border-[#E62129]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Folder className="w-4 h-4 text-[#FCA5A5] shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    {isCurrent && <Check className="w-4 h-4 text-[#FCA5A5] shrink-0" />}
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
                className="af-crimson-btn min-h-[42px] px-3.5 rounded-xl text-[#F1F5F9] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 mt-1"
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
