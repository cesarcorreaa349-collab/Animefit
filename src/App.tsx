import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Coins,
  Download,
  Dumbbell,
  HelpCircle,
  LogOut,
  PackageOpen,
  Store,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { AnimatedCounter } from './components/AnimatedCounter';
import { AuthScreen } from './components/AuthScreen';
import { BodegaTab } from './components/BodegaTab';
import { AmbientParticles } from './components/AmbientParticles';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CharacterTab } from './components/CharacterTab';
import {
  LevelUpCelebration,
  LevelUpCelebrationEvent,
} from './components/LevelUpCelebration';
import {
  SparkBurstOverlay,
  type SparkBurstEvent,
} from './components/SparkBurstOverlay';
import { Modal } from './components/Modal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { type PetPackOpenResult } from './components/PetPackOpenerSection';
import type { PetPackId } from './data/petsCatalog';
import { PvpTab } from './components/PvpTab';
import { ShopTab, type ShopSubTab } from './components/ShopTab';
import { StoryTab } from './components/StoryTab';
import {
  RoomClearRewardResult,
  TowerFloorClearResult,
  type RunAwardedChestResult,
  type RunMissionRewardPayload,
} from './components/RoomTowerMode';
import { TrainTab } from './components/TrainTab';
import {
  WeeklySundaySummaryModal,
  formatLocalDateKey,
} from './components/WeeklySundaySummary';
import { OfflineNoticeBanner } from './components/OfflineNoticeBanner';
import { WelcomeTutorialModal } from './components/WelcomeTutorialModal';
import {
  applyDetectedStepsToWellness,
  getLocalDateKey,
} from './components/WellnessTrackerSection';
import {
  ACCESSORY_MAX_MASTERY,
  getAccessoryById,
  getOwnedAccessoryIds,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from './data/accessoriesCatalog';
import {
  BODEGA_CHEST_META,
  createBodegaChestItem,
} from './data/bodegaCatalog';
import {
  addBattlePassZeni,
  BATTLE_PASS_MAX_TIER,
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_NAME,
  BATTLE_PASS_XP_PER_TIER,
  computeBattlePassZeniReward,
  getActiveBattlePassSeason,
  isValidBodegaChestKind,
  normalizeBattlePassState,
} from './data/battlePassCatalog';
import { getMiniPetById } from './data/petsCatalog';
import { getSagaById } from './data/sagasCatalog';
import {
  getShopItemById,
  getUnlockedCharacterIds,
  toShopLocalDateKey,
} from './data/shopCatalog';
import {
  getStreakRewardById,
  getUnlockedStreakRewardIds,
  isStreakRewardUnlocked,
} from './data/streakRewards';
import { useAutoPedometer } from './hooks/useAutoPedometer';
import { useInactivityNotifications } from './hooks/useInactivityNotifications';
import { usePvpSocket } from './hooks/usePvpSocket';
import {
  AccessorySlot,
  ActiveWorkout,
  AppDB,
  AthleteProfileSetup,
  BodegaChestItem,
  ChestRewardSummary,
  DailyPvpXpTracker,
  DailyWellnessState,
  EquippedCosmetics,
  ExerciseDef,
  FriendNotification,
  MainTab,
  NewContentIndicators,
  PvpMatchKind,
  Routine,
  RoutineFolder,
  StoryChapter,
  StoryProgress,
  UserProfile,
  WorkoutCompletionFeedback,
  WorkoutSummaryInfo,
} from './types/animefit';
import {
  claimFirstRunModeChest,
  claimRecord25MilestoneChest,
  claimWorkoutSessionChest,
  openBodegaChestTransaction,
  rollTwentyFiveWaveBossDrop,
  type OpenBodegaChestResult,
} from './utils/chestRewards';
import {
  buildUserBackupJson,
  type AnimeFitUserBackupPayload,
} from './utils/backupJson';
import {
  sanitizeCustomExerciseGoals,
  saveCustomExerciseGoals,
  saveOneRmGoals,
} from './utils/exerciseGoals';
import {
  replaceEquipmentLoadouts,
  saveLastBackupAt,
  shouldShowBackupReminder,
  snoozeBackupReminder,
} from './utils/appEnhancements';
import {
  applyVisualPreferencesToDocument,
  loadVisualPreferences,
  resolveActiveThemeAccent,
  saveVisualPreferences,
  subscribeVisualPreferences,
} from './utils/visualPreferences';
import { saveFeaturedBadgeId } from './utils/trainingAchievements';
import { saveBilboState } from './utils/bilboMethod';
import {
  progressDailyMissions,
  saveDailyMissionsState,
} from './utils/dailyMissions';
import {
  AuthSessionPayload,
  FURY_MODE_ATK_BONUS_PCT,
  activateFuryModeState,
  apiChangePassword,
  apiCreateGroup,
  apiDeleteAccount,
  apiLogin,
  apiLogout,
  apiMarkFriendNotificationsRead,
  apiRegister,
  apiToggleGroup,
  assignCharacterBySex,
  buildAppDBFromServerAuth,
  buildRoutinesFromOnboarding,
  buyAccessoryShopItemTransaction,
  buyAccessorySupplyBoxTransaction,
  buyPetTransaction,
  buyShopCharacterTransaction,
  buyShopItemTransaction,
  clearLocalDeviceCache,
  computeNextDailyStreakOnWorkout,
  computeRoomClearSecondaryReward,
  computeStoryCoinReward,
  computeStorySecondaryReward,
  computeSurvivalCoinReward,
  computeTowerFloorClearReward,
  computeWorkoutCoinReward,
  consumeInventoryItemTransaction,
  equipAccessoryTransaction,
  equipBestAccessoriesTransaction,
  equipCosmeticTransaction,
  equipPetTransaction,
  type AccessoryTransactionResult,
  getActiveCharacterStage,
  getCharacterById,
  getExerciseById,
  getGlobalExerciseBaseline,
  getLevelInfo,
  getLevelStatGainDelta,
  getStoryDailyStatus,
  installGlobalAudioUnlockOnce,
  loadDB,
  markExplicitLogout,
  mergeRichUserProfiles,
  openPetPackTransaction,
  persistDB,
  playConsumeItemSound,
  playEvolutionSound,
  playShopCoinSound,
  playStreakCelebrationSound,
  pushDBToServer,
  removeUserFromDB,
  resolveUsername,
  sanitizeDB,
  sellInventoryItemTransaction,
  syncDBFromBackups,
  toggleFavoritePetTransaction,
} from './utils/animefit';
import { buildEnrichedCompletionFeedback } from './utils/workoutFeedback';
import {
  clearAllTactilePress,
  installGlobalTactilePress,
} from './utils/tactilePress';

interface ToastItem {
  id: number;
  text: string;
  variant?: 'default' | 'achievement';
  title?: string;
  subtitle?: string;
}

export default function App() {
  const [db, setDb] = useState<AppDB>(() => loadDB());
  const [mainTab, setMainTab] = useState<MainTab>('entrenar');
  const [shopSubTab, setShopSubTab] = useState<ShopSubTab>('sobres');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [assignedCharId, setAssignedCharId] = useState<string | null>(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [editingProfileOpen, setEditingProfileOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const tutorialDismissedRef = useRef<Set<string>>(new Set());
  const [sundaySummaryOpen, setSundaySummaryOpen] = useState(false);
  const sundayDismissedRef = useRef<Set<string>>(new Set());
  const [inactivitySessionDismissed, setInactivitySessionDismissed] =
    useState(false);
  const [levelUpEvent, setLevelUpEvent] =
    useState<LevelUpCelebrationEvent | null>(null);
  const [sparkBurstEvent, setSparkBurstEvent] =
    useState<SparkBurstEvent | null>(null);
  const [pvpFullscreenLocal, setPvpFullscreenLocal] = useState(false);
  const levelUpTimerRef = useRef<number | null>(null);
  const lastCelebratedUnlockRef = useRef<string | null>(null);

  const triggerSparkBurst = useCallback(
    (payload: Omit<SparkBurstEvent, 'id'>) => {
      setSparkBurstEvent({ id: Date.now() + Math.floor(Math.random() * 1000), ...payload });
    },
    []
  );

  useEffect(() => installGlobalTactilePress(), []);

  useEffect(() => {
    clearAllTactilePress();
  }, [mainTab]);

  const triggerLevelUpCelebration = useCallback(
    (
      newLevel: number,
      evolved: boolean,
      stageName: string,
      auraColor: string,
      charId?: string,
      prevStageName?: string,
      hpGain?: number,
      atkGain?: number
    ) => {
      const dedupeKey = `${charId || 'hero'}_${newLevel}_${stageName}`;
      if (lastCelebratedUnlockRef.current === dedupeKey) {
        return;
      }
      lastCelebratedUnlockRef.current = dedupeKey;

      if (levelUpTimerRef.current) {
        window.clearTimeout(levelUpTimerRef.current);
      }
      playEvolutionSound(evolved);
      setLevelUpEvent({
        id: Date.now(),
        newLevel,
        evolved,
        stageName,
        prevStageName,
        charId,
        auraColor,
        hpGain,
        atkGain,
      });
      levelUpTimerRef.current = window.setTimeout(() => {
        setLevelUpEvent(null);
        levelUpTimerRef.current = null;
      }, 2900);
    },
    []
  );

  useEffect(() => {
    const cleanupUnlock = installGlobalAudioUnlockOnce();
    return () => {
      cleanupUnlock();
      if (levelUpTimerRef.current) {
        window.clearTimeout(levelUpTimerRef.current);
      }
    };
  }, []);

  const pushToast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, variant: 'default' }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3100);
  }, []);

  const pushAchievementToast = useCallback(
    (title: string, text: string, subtitle?: string) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, variant: 'achievement', title, text, subtitle },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5200);
    },
    []
  );

  const latestDbRef = useRef(db);
  latestDbRef.current = db;

  const updateDb = useCallback(
    (updater: (prev: AppDB) => AppDB, immediateServer = false) => {
      setDb((prev) => {
        const next = updater(prev);
        latestDbRef.current = next;
        persistDB(next, immediateServer);
        return next;
      });
    },
    []
  );

  const [serverSessionEpoch, setServerSessionEpoch] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void syncDBFromBackups(loadDB()).then((synced) => {
      if (!cancelled && synced) {
        latestDbRef.current = synced;
        setDb(synced);
        setServerSessionEpoch((n) => n + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const flush = () => {
      const snapshot = latestDbRef.current;
      if (!snapshot.sessionUser) return;
      persistDB(snapshot, false);
      pushDBToServer(snapshot, true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const resolvedSession = resolveUsername(db.users, db.sessionUser);
  const currentUser: UserProfile | null = resolvedSession
    ? db.users[resolvedSession] || null
    : null;

  const activeWorkout: ActiveWorkout | null = currentUser
    ? db.activeWorkouts[currentUser.username] || null
    : null;

  const closeWelcomeTutorial = useCallback(() => {
    setTutorialOpen(false);
    if (!currentUser) return;
    const key = currentUser.username.toLowerCase();
    tutorialDismissedRef.current.add(key);
    try {
      window.localStorage.setItem(`animefit_welcome_tutorial_seen_v1_${key}`, '1');
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  useEffect(() => {
    if (
      !currentUser ||
      !currentUser.profileSetup ||
      editingProfileOpen ||
      assignedCharId !== null ||
      activeWorkout
    ) {
      return;
    }
    const key = currentUser.username.toLowerCase();
    if (tutorialDismissedRef.current.has(key)) return;
    let seen = false;
    try {
      seen =
        window.localStorage.getItem(`animefit_welcome_tutorial_seen_v1_${key}`) ===
        '1';
    } catch {
      seen = false;
    }
    if (!seen && (currentUser.workoutsDone || 0) === 0) {
      setTutorialOpen(true);
    }
  }, [currentUser, editingProfileOpen, assignedCharId, activeWorkout]);

  const closeSundaySummary = useCallback(() => {
    setSundaySummaryOpen(false);
    if (!currentUser) return;
    const todayKey = formatLocalDateKey(new Date());
    const seenKey = `${currentUser.username.toLowerCase()}_${todayKey}`;
    sundayDismissedRef.current.add(seenKey);
    try {
      window.localStorage.setItem(
        `animefit_sunday_summary_seen_v1_${seenKey}`,
        '1'
      );
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  useEffect(() => {
    const now = new Date();
    const day = now.getDay();
    if (day !== 0 && day !== 1) return;
    if (
      !currentUser ||
      !currentUser.profileSetup ||
      editingProfileOpen ||
      assignedCharId !== null ||
      activeWorkout ||
      tutorialOpen
    ) {
      return;
    }
    const todayKey = formatLocalDateKey(now);
    const seenKey = `${currentUser.username.toLowerCase()}_${todayKey}`;
    if (sundayDismissedRef.current.has(seenKey)) return;
    let seen = false;
    try {
      seen =
        window.localStorage.getItem(
          `animefit_sunday_summary_seen_v1_${seenKey}`
        ) === '1';
    } catch {
      seen = false;
    }
    if (!seen) {
      setSundaySummaryOpen(true);
    }
  }, [
    currentUser,
    editingProfileOpen,
    assignedCharId,
    activeWorkout,
    tutorialOpen,
  ]);

  const handlePvpReward = useCallback(
    (payload: {
      xpEarned: number;
      coinsEarned?: number;
      zeniEarned?: number;
      matchKind?: PvpMatchKind;
      xpCapReached?: boolean;
      dailyXpEarned?: number;
      dailyXpCap?: number;
      notice?: string;
      won: boolean;
      totalXp?: number;
      totalCoins?: number;
      pvpWins?: number;
      pvpLosses?: number;
      pvpDailyXp?: DailyPvpXpTracker;
    }) => {
      if (!currentUser) return;
      const prevLevel = getLevelInfo(currentUser.xp).level;
      const prevStage = getActiveCharacterStage(currentUser);
      const nextXpEst =
        typeof payload.totalXp === 'number'
          ? payload.totalXp
          : (currentUser.xp || 0) + payload.xpEarned;
      const nextLevel = getLevelInfo(nextXpEst).level;
      const nextStage = getActiveCharacterStage({ ...currentUser, xp: nextXpEst });
      const evolved = nextStage.stageName !== prevStage.stageName;

      const zeniGain = Math.max(0, Math.floor(Number(payload.zeniEarned || 0)));
      const bpPreview = zeniGain > 0 ? addBattlePassZeni(currentUser, zeniGain) : null;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const bpNext = zeniGain > 0 ? addBattlePassZeni(u, zeniGain).nextState : u.battlePass;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              xp:
                typeof payload.totalXp === 'number'
                  ? payload.totalXp
                  : (u.xp || 0) + payload.xpEarned,
              coins:
                typeof payload.totalCoins === 'number'
                  ? payload.totalCoins
                  : Math.max(0, (u.coins || 0) + (payload.coinsEarned || 0)),
              pvpWins:
                typeof payload.pvpWins === 'number'
                  ? payload.pvpWins
                  : (u.pvpWins || 0) + (payload.won ? 1 : 0),
              pvpLosses:
                typeof payload.pvpLosses === 'number'
                  ? payload.pvpLosses
                  : (u.pvpLosses || 0) + (payload.won ? 0 : 1),
              pvpDailyXp: payload.pvpDailyXp ?? u.pvpDailyXp,
              battlePass: bpNext,
            },
          },
        };
      }, true);

      if (nextLevel > prevLevel || evolved) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          nextLevel,
          prevStage.stageIndex,
          nextStage.stageIndex
        );
        triggerLevelUpCelebration(
          nextLevel,
          evolved,
          nextStage.stageName,
          nextStage.char.auraColor,
          currentUser.charId,
          prevStage.stageName,
          delta.hpGain,
          delta.atkGain
        );
      }

      const coinsGained = Math.max(0, Number(payload.coinsEarned || 0));
      if (bpPreview?.unlockedNewTier) {
        const tier = Math.min(
          BATTLE_PASS_MAX_TIER,
          Math.floor(bpPreview.nextState.zeniXp / BATTLE_PASS_XP_PER_TIER)
        );
        pushToast(
          `🏆 ¡Pase de Batalla Nivel ${tier} desbloqueado! (${BATTLE_PASS_TOKEN_ICON} +${zeniGain} ${BATTLE_PASS_TOKEN_NAME}).`
        );
      }
      if (payload.notice) {
        pushToast(payload.notice);
      } else {
        const rewardParts: string[] = [];
        if (payload.xpEarned > 0) rewardParts.push(`+${payload.xpEarned} XP`);
        if (coinsGained > 0) rewardParts.push(`+${coinsGained} monedas`);
        if (zeniGain > 0) {
          rewardParts.push(`${BATTLE_PASS_TOKEN_ICON} +${zeniGain} ${BATTLE_PASS_TOKEN_NAME}`);
        }
        const suffix = rewardParts.length > 0 ? rewardParts.join(' · ') : '0 XP / 0 monedas';
        pushToast(
          payload.won
            ? `🏆 ¡Victoria PvP! ${suffix}.`
            : `⚔️ Duelo PvP finalizado: ${suffix}.`
        );
      }
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const toastedFriendNotifIdsRef = useRef<Set<string>>(new Set());

  const showLocalPwaNotification = useCallback(
    async (title: string, body: string, tag: string) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;
      if ('serviceWorker' in navigator) {
        try {
          const reg = await Promise.race<ServiceWorkerRegistration | null>([
            navigator.serviceWorker.ready,
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1200)),
          ]);
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              badge: '/pwa-192x192.png',
              tag,
              data: { url: '/' },
            });
            return;
          }
        } catch {
          // fallback below
        }
      }
      try {
        new Notification(title, { body, icon: '/pwa-192x192.png' });
      } catch {
        // ignore in browsers disallowing window Notification constructor
      }
    },
    []
  );

  const showFriendSystemNotification = useCallback(
    async (notif: FriendNotification) => {
      await showLocalPwaNotification(
        '🤝 ¡Nuevo amigo en AnimeFit!',
        `${notif.fromUsername} (Nv.${notif.fromLevel}) te agregó como amigo.`,
        `animefit-friend-${notif.id}`
      );
    },
    [showLocalPwaNotification]
  );

  const handleIncomingFriendAdded = useCallback(
    (notif: FriendNotification) => {
      if (!currentUser) return;
      const username = currentUser.username;
      updateDb((prev) => {
        const u = prev.users[username];
        if (!u) return prev;
        const existing = u.friendNotifications || [];
        if (existing.some((n) => n.id === notif.id)) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [username]: {
              ...u,
              friendNotifications: [notif, ...existing].slice(0, 25),
            },
          },
        };
      }, false);

      if (!toastedFriendNotifIdsRef.current.has(notif.id)) {
        toastedFriendNotifIdsRef.current.add(notif.id);
        pushToast(
          `🤝 ¡${notif.fromUsername} (Nv.${notif.fromLevel}) te agregó como amigo!`
        );
        void showFriendSystemNotification(notif);
      }
    },
    [currentUser, pushToast, showFriendSystemNotification, updateDb]
  );

  useEffect(() => {
    if (!currentUser) return;
    const unread = (currentUser.friendNotifications || []).filter(
      (n) => !n.read && !toastedFriendNotifIdsRef.current.has(n.id)
    );
    if (unread.length === 0) return;
    unread.forEach((n) => toastedFriendNotifIdsRef.current.add(n.id));
    if (unread.length === 1) {
      pushToast(
        `🤝 ¡${unread[0].fromUsername} (Nv.${unread[0].fromLevel}) te agregó como amigo!`
      );
      void showFriendSystemNotification(unread[0]);
    } else {
      pushToast(
        `🤝 Tienes ${unread.length} notificaciones de nuevos amigos en Ranking.`
      );
    }
  }, [currentUser, pushToast, showFriendSystemNotification]);

  const handlePvpSessionResumed = useCallback(
    (payload: AuthSessionPayload) => {
      setDb((prev) => {
        const mergedUsers = {
          ...(payload.publicUsers || {}),
          ...prev.users,
        };
        const activeUsername = prev.sessionUser;
        if (activeUsername && payload.user && prev.users[activeUsername]) {
          mergedUsers[activeUsername] = mergeRichUserProfiles(
            prev.users[activeUsername],
            payload.user
          ).merged;
        }
        const next: AppDB = {
          ...prev,
          users: mergedUsers,
          groups:
            payload.groups && payload.groups.length > 0
              ? payload.groups
              : prev.groups,
        };
        latestDbRef.current = next;
        return next;
      });
    },
    []
  );

  const pvp = usePvpSocket({
    user: currentUser,
    serverSessionEpoch,
    onNotify: pushToast,
    onFriendAdded: handleIncomingFriendAdded,
    onSessionResumed: handlePvpSessionResumed,
    onReward: handlePvpReward,
  });

  useEffect(() => {
    const syncClass = () => {
      setPvpFullscreenLocal(
        document.body.classList.contains('af-pvp-fullscreen-active')
      );
    };
    const onFsEvt = (ev: Event) => {
      const detail = (ev as CustomEvent<boolean>).detail;
      setPvpFullscreenLocal(Boolean(detail));
    };
    syncClass();
    window.addEventListener('af-pvp-fullscreen-change', onFsEvt as EventListener);
    return () => {
      window.removeEventListener('af-pvp-fullscreen-change', onFsEvt as EventListener);
    };
  }, []);

  const hideAppChromeForDuel = Boolean(pvp.duel3dState) || pvpFullscreenLocal;

  const handleLogin = async (rawIdentifier: string, rawPass: string) => {
    const identifier = rawIdentifier.trim();
    const pass = rawPass.trim();
    if (!identifier || !pass) {
      pushToast('Ingresa tu usuario/correo y contraseña.');
      return;
    }

    const res = await apiLogin(identifier, pass);
    if (!res.ok) {
      pushToast(res.error);
      return;
    }

    markExplicitLogout(false);
    const next = buildAppDBFromServerAuth(res.data);
    setDb(next);
    persistDB(next, false);
    setServerSessionEpoch((n) => n + 1);
    setMainTab('entrenar');
  };

  const handleRegister = async (
    rawUsername: string,
    rawEmail: string,
    rawPass: string
  ) => {
    const username = rawUsername.trim();
    const email = rawEmail.trim().toLowerCase();
    const pass = rawPass.trim();

    if (username.length < 3 || pass.length < 3) {
      pushToast('Usuario y contraseña deben tener al menos 3 caracteres.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      pushToast('Ingresa un correo electrónico válido.');
      return;
    }

    const res = await apiRegister(username, email, pass);
    if (!res.ok) {
      pushToast(res.error);
      return;
    }

    markExplicitLogout(false);
    const next = buildAppDBFromServerAuth(res.data);
    setDb(next);
    persistDB(next, false);
    setServerSessionEpoch((n) => n + 1);
    setMainTab('entrenar');
    setAssignedCharId(null);
  };

  const handleSaveProfileSetup = (setup: AthleteProfileSetup) => {
    if (!currentUser) return;
    const isInitialOnboarding = !currentUser.profileSetup;
    const nextChar = assignCharacterBySex(
      setup.sex,
      currentUser.email,
      currentUser.charId
    );
    const charChanged = nextChar.id !== currentUser.charId;

    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      if (!u) return prev;
      let nextRoutines = u.routines;
      if (isInitialOnboarding) {
        const customRoutines = buildRoutinesFromOnboarding(setup, u.username);
        const nonStarter = u.routines.filter(
          (r) => !r.id.startsWith('r_starter_')
        );
        nextRoutines = [...customRoutines, ...nonStarter];
      }
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            charId: nextChar.id,
            profileSetup: setup,
            routines: nextRoutines,
          },
        },
      };
    }, true);

    setEditingProfileOpen(false);
    if (isInitialOnboarding || charChanged) {
      setAssignedCharId(nextChar.id);
      pushToast(
        `🎲 ¡Guerrero asignado (${setup.sex}): ${nextChar.name}!`
      );
    } else {
      pushToast('✅ Perfil de "Mi usuario" actualizado.');
    }
  };

  const handleLogout = () => {
    setAssignedCharId(null);
    setConfirmLogoutOpen(false);
    markExplicitLogout(true);
    void apiLogout();
    void clearLocalDeviceCache();
    setDb((prev) => ({
      ...prev,
      sessionUser: null,
      activeWorkouts: {},
    }));
    setMainTab('entrenar');
  };

  const handleDeleteAccount = () => {
    if (!currentUser) return;
    const deletedName = currentUser.username;
    setAssignedCharId(null);
    markExplicitLogout(true);
    void apiDeleteAccount();
    void clearLocalDeviceCache();
    setDb((prev) => ({
      ...removeUserFromDB(prev, deletedName),
      sessionUser: null,
    }));
    setMainTab('entrenar');
    pushToast(`Cuenta "${deletedName}" eliminada. Ya puedes crear una nueva.`);
  };

  const handleChangePassword = useCallback(
    async (newPassword: string) => {
      const res = await apiChangePassword(newPassword);
      if (res.ok) {
        pushToast('🔑 Contraseña actualizada correctamente.');
      }
      return res;
    },
    [pushToast]
  );

  const handleStartFreeWorkout = () => {
    if (!currentUser) return;
    const workout: ActiveWorkout = {
      name: 'Entrenamiento Libre',
      startedAt: Date.now(),
      restEndAt: null,
      restDuration: 90,
      exercises: [],
    };
    updateDb((prev) => ({
      ...prev,
      activeWorkouts: {
        ...prev.activeWorkouts,
        [currentUser.username]: workout,
      },
    }));
  };

  const handleStartRoutineWorkout = (routineId: string) => {
    if (!currentUser) return;
    const routine = currentUser.routines.find((r) => r.id === routineId);
    if (!routine) return;

    const exercises = routine.exercises.map((re) => {
      const sets =
        re.plannedSets && re.plannedSets.length > 0
          ? re.plannedSets.map((ps) => ({
              weight: ps.weight,
              reps: ps.reps,
              done: false,
              isPR: false,
            }))
          : Array.from({ length: Math.max(1, re.sets || 1) }, () => ({
              weight: '' as const,
              reps: re.targetReps
                ? parseInt(re.targetReps, 10) || ('' as const)
                : ('' as const),
              done: false,
              isPR: false,
            }));
      const def = getExerciseById(re.exId, currentUser);
      const baseline = getGlobalExerciseBaseline(currentUser, re.exId, {
        exName: def?.name,
        isCardio: def?.isCardio,
        isBodyweight: def?.isBodyweight,
      });
      return {
        exId: re.exId,
        exName: def?.name,
        targetReps: re.targetReps,
        supersetGroup: re.supersetGroup,
        notes: re.notes || currentUser.exerciseNotes?.[re.exId] || undefined,
        baselinePr: baseline.bestPr,
        baselineHasPrior: baseline.hasPriorRecord,
        sets,
      };
    });

    const workout: ActiveWorkout = {
      name: routine.name,
      startedAt: Date.now(),
      restEndAt: null,
      restDuration: 90,
      exercises,
    };
    updateDb((prev) => ({
      ...prev,
      activeWorkouts: {
        ...prev.activeWorkouts,
        [currentUser.username]: workout,
      },
    }));
  };

  const handleUpdateActiveWorkout = useCallback(
    (updater: (prev: ActiveWorkout) => ActiveWorkout) => {
      setDb((prev) => {
        if (!prev.sessionUser) return prev;
        const curr = prev.activeWorkouts[prev.sessionUser];
        if (!curr) return prev;
        const nextWorkout = updater(curr);
        const next: AppDB = {
          ...prev,
          activeWorkouts: {
            ...prev.activeWorkouts,
            [prev.sessionUser]: nextWorkout,
          },
        };
        persistDB(next);
        return next;
      });
    },
    []
  );

  const handleRecordPR = useCallback((exId: string, score: number) => {
    setDb((prev) => {
      if (!prev.sessionUser) return prev;
      const u = prev.users[prev.sessionUser];
      if (!u) return prev;
      const prevPR = u.prs[exId] || 0;
      if (score <= prevPR) return prev;
      const next: AppDB = {
        ...prev,
        users: {
          ...prev.users,
          [prev.sessionUser]: {
            ...u,
            prs: { ...u.prs, [exId]: score },
          },
        },
      };
      persistDB(next);
      return next;
    });
  }, []);

  const handleRecordOneRM = useCallback(
    (params: {
      exId: string;
      exerciseName: string;
      newOneRm: number;
      prevOneRm: number;
      weight: number;
      reps: number;
      isAchievement: boolean;
    }) => {
      const {
        exId,
        exerciseName,
        newOneRm,
        prevOneRm,
        weight,
        reps,
        isAchievement,
      } = params;
      if (newOneRm <= 0) return;

      setDb((prev) => {
        if (!prev.sessionUser) return prev;
        const u = prev.users[prev.sessionUser];
        if (!u) return prev;
        const existingStored = Number(u.oneRmRecords?.[exId] || 0);
        if (newOneRm <= existingStored) return prev;
        const next: AppDB = {
          ...prev,
          users: {
            ...prev.users,
            [prev.sessionUser]: {
              ...u,
              oneRmRecords: {
                ...(u.oneRmRecords || {}),
                [exId]: newOneRm,
              },
            },
          },
        };
        persistDB(next, isAchievement);
        return next;
      });

      if (isAchievement && prevOneRm > 0) {
        const diff = Math.round((newOneRm - prevOneRm) * 10) / 10;
        const title = '🏅 ¡Logro Desbloqueado: Nuevo 1RM!';
        const text = `${exerciseName}: ${newOneRm} kg (+${diff} kg sobre ${prevOneRm} kg)`;
        const subtitle = `${weight} kg × ${reps} reps · Fórmula 1RM superada`;
        pushAchievementToast(title, text, subtitle);
        triggerSparkBurst({
          variant: 'pr',
          accentColor: '#FACC15',
          secondaryColor: '#22C55E',
        });
        void showLocalPwaNotification(
          title,
          `${text} (${weight} kg × ${reps} reps)`,
          `animefit-1rm-${exId}-${newOneRm}`
        );
      }
    },
    [pushAchievementToast, showLocalPwaNotification, triggerSparkBurst]
  );

  const handleCancelActiveWorkout = () => {
    if (!currentUser) return;
    updateDb((prev) => {
      const nextActive = { ...prev.activeWorkouts };
      delete nextActive[currentUser.username];
      return { ...prev, activeWorkouts: nextActive };
    });
  };

  const handleFinishActiveWorkout = (options?: {
    customDurationMs?: number;
  }): WorkoutSummaryInfo | null => {
    if (!currentUser || !activeWorkout) return null;

    let completedSets = 0;
    let prCount = 0;
    let surpassedExerciseCount = 0;
    let oneRmRecordCount = 0;
    let totalVolume = 0;
    let cardioSets = 0;
    let strengthSets = 0;
    let heavySetsCount = 0;
    let highRepSetsCount = 0;
    const muscleSetCounts: Record<string, number> = {};

    const updatedPrs: Record<string, number> = { ...(currentUser.prs || {}) };
    const updatedOneRm: Record<string, number> = {
      ...(currentUser.oneRmRecords || {}),
    };

    activeWorkout.exercises.forEach((item) => {
      const exDef = getExerciseById(item.exId, currentUser);
      const isCardio = Boolean(exDef?.isCardio);
      const isBodyweight = Boolean(exDef?.isBodyweight);
      const exName = item.exName || exDef?.name;
      const muscleLabel = exDef?.muscle ? String(exDef.muscle) : '';

      // Baseline BEFORE this session started (prefer snapshotted baseline; fallback to history-only)
      let hadPrior = item.baselineHasPrior;
      let priorPr = item.baselinePr;
      if (hadPrior === undefined || priorPr === undefined) {
        const histBaseline = getGlobalExerciseBaseline(
          { ...currentUser, prs: {}, oneRmRecords: {} },
          item.exId,
          { exName, isCardio, isBodyweight }
        );
        hadPrior = histBaseline.hasPriorRecord;
        priorPr = histBaseline.bestPr;
      }

      let bestSessionScore = 0;
      let bestSessionOneRm = 0;

      item.sets.forEach((s) => {
        if (!s.done) return;
        completedSets++;
        if (s.isOneRmPR) oneRmRecordCount++;
        const w = Math.max(0, Number(s.weight) || 0);
        const r = Math.max(0, Number(s.reps) || 0);
        totalVolume += w * r;

        if (isCardio) {
          cardioSets++;
        } else {
          strengthSets++;
          if (r > 0 && r <= 6 && w > 0) heavySetsCount++;
          if (r >= 15) highRepSetsCount++;
        }
        if (muscleLabel) {
          muscleSetCounts[muscleLabel] = (muscleSetCounts[muscleLabel] || 0) + 1;
        }

        const score = isCardio ? w : isBodyweight && w === 0 ? r : w;
        if (score > bestSessionScore) bestSessionScore = score;
        if (!isCardio && w > 0 && r > 0) {
          const est =
            r <= 1
              ? Math.round(w * 10) / 10
              : Math.round(w * (1 + r / 30) * 10) / 10;
          if (est > bestSessionOneRm) bestSessionOneRm = est;
        }
      });

      if (bestSessionScore > 0) {
        if (bestSessionScore > (updatedPrs[item.exId] || 0)) {
          updatedPrs[item.exId] = bestSessionScore;
        }
        if (hadPrior && priorPr > 0 && bestSessionScore > priorPr) {
          surpassedExerciseCount++;
          prCount++;
        } else if (!hadPrior) {
          // 1st time recording this exercise: save initial PR silently with 0 extra XP
        }
      }
      if (!isCardio && bestSessionOneRm > 0) {
        if (bestSessionOneRm > (updatedOneRm[item.exId] || 0)) {
          updatedOneRm[item.exId] = bestSessionOneRm;
        }
      }
    });

    if (completedSets === 0) {
      pushToast('Confirma al menos 1 serie con ✓ antes de terminar.');
      return null;
    }

    const prevLevel = getLevelInfo(currentUser.xp).level;
    const prevStageObj = getActiveCharacterStage(currentUser);
    const prevStage = prevStageObj.stageName;

    const roundedVolume = Math.round(totalVolume);
    const baseVolumeXp = Math.floor(totalVolume / 20);
    const prBonusXp = surpassedExerciseCount * 15;
    const prBonusSecondary = surpassedExerciseCount * 6;
    const earnedXp = baseVolumeXp + prBonusXp;
    const earnedCoins = computeWorkoutCoinReward(
      baseVolumeXp,
      surpassedExerciseCount
    );

    const dmRes = progressDailyMissions(currentUser.username, {
      workouts: 1,
      bossesOrPrs: surpassedExerciseCount > 0 ? 1 : 0,
    });
    const missionCoins = dmRes.totalRewardCoins;
    const missionSecondary = dmRes.totalRewardSecondary;
    const missionXp = dmRes.totalRewardXp;

    const streakUpdate = computeNextDailyStreakOnWorkout(currentUser, new Date());
    const workoutSessionId = `ws_${activeWorkout.startedAt}_${(activeWorkout.name || 'session').trim()}`;
    const workoutChestKind = surpassedExerciseCount > 0 ? 'ki' : 'dojo';
    const workoutChestOrigin =
      surpassedExerciseCount > 0
        ? `Entreno con Récord PR: ${activeWorkout.name}`
        : `Entrenamiento completado: ${activeWorkout.name}`;

    const bodegaChestGranted = claimWorkoutSessionChest(currentUser, {
      sessionId: workoutSessionId,
      kind: workoutChestKind,
      origin: workoutChestOrigin,
    }).chest;

    const nextFuryMode = activateFuryModeState(activeWorkout.name);
    const nextXp = currentUser.xp + earnedXp + missionXp;
    const newLevel = getLevelInfo(nextXp).level;
    const newStageObj = getActiveCharacterStage({ ...currentUser, xp: nextXp });
    const evolved = newStageObj.stageName !== prevStage;

    const finalDurationMs =
      options?.customDurationMs !== undefined &&
      Number.isFinite(options.customDurationMs) &&
      options.customDurationMs > 0
        ? Math.round(options.customDurationMs)
        : Math.max(1000, Date.now() - activeWorkout.startedAt);

    const historyEntry = {
      date: new Date().toISOString(),
      name: activeWorkout.name,
      durationMs: finalDurationMs,
      sets: completedSets,
      volume: roundedVolume,
      xp: earnedXp + missionXp,
      exercises: activeWorkout.exercises,
    };

    const prevSalasBoostCharges = Math.max(
      0,
      Number(currentUser.salasWorkoutBoost?.charges || 0)
    );
    const totalSalasBoostCharges = Math.min(3, prevSalasBoostCharges + 1);

    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const nextHistory = [...(u.history || []), historyEntry].slice(-60);
      const nextActive = { ...prev.activeWorkouts };
      delete nextActive[currentUser.username];
      const uPrevCharges = Math.max(0, Number(u.salasWorkoutBoost?.charges || 0));
      const uNextCharges = Math.min(3, uPrevCharges + 1);

      const baseUpdatedUser: UserProfile = {
        ...u,
        xp: u.xp + earnedXp + missionXp,
        coins: Math.max(0, Number(u.coins || 0)) + earnedCoins + missionCoins,
        secondaryCoins:
          Math.max(0, Number(u.secondaryCoins || 0)) +
          prBonusSecondary +
          missionSecondary,
        workoutsDone: (u.workoutsDone || 0) + 1,
        prs: updatedPrs,
        oneRmRecords: updatedOneRm,
        dailyStreakCount: streakUpdate.nextStreak,
        dailyStreakBest: streakUpdate.bestStreak,
        dailyStreakLastDate: streakUpdate.localDateKey,
        furyMode: nextFuryMode,
        salasWorkoutBoost: {
          charges: uNextCharges,
          lastWorkoutDate: new Date().toISOString(),
          lastWorkoutName: activeWorkout.name,
        },
        history: nextHistory,
      };

      const finalUser = claimWorkoutSessionChest(baseUpdatedUser, {
        sessionId: workoutSessionId,
        kind: workoutChestKind,
        origin: workoutChestOrigin,
      }).user;

      return {
        ...prev,
        activeWorkouts: nextActive,
        users: {
          ...prev.users,
          [currentUser.username]: finalUser,
        },
      };
    }, true);

    playStreakCelebrationSound();

    if (bodegaChestGranted) {
      pushToast(
        `🔥 ¡Modo Furia activado por 6h (+${FURY_MODE_ATK_BONUS_PCT}% ATK)! Y recibiste ${BODEGA_CHEST_META[bodegaChestGranted.kind].badgeIcon} ${BODEGA_CHEST_META[bodegaChestGranted.kind].name} en Bodega.`
      );
    } else {
      pushToast(
        `🔥 ¡Modo Furia activado por 6h (+${FURY_MODE_ATK_BONUS_PCT}% ATK)!`
      );
    }

    if (prBonusSecondary > 0) {
      pushToast(
        `🏅 ¡${surpassedExerciseCount} PR(s) superado(s)! +${prBonusXp} XP y ${SECONDARY_CURRENCY_ICON} +${prBonusSecondary} ${SECONDARY_CURRENCY_NAME}.`
      );
    }

    if (dmRes.newlyCompleted.length > 0) {
      const titles = dmRes.newlyCompleted.map((m) => `${m.icon} ${m.title}`).join(' · ');
      pushToast(
        `🎯 Misión diaria completada (${titles}): ${SECONDARY_CURRENCY_ICON} +${missionSecondary}, +${missionCoins} monedas, +${missionXp} XP.`
      );
    }

    const prevUnlockedCosmetics = new Set(getUnlockedStreakRewardIds(currentUser));
    const nextUnlockedCosmetics = getUnlockedStreakRewardIds({
      dailyStreakCount: streakUpdate.nextStreak,
      dailyStreakBest: streakUpdate.bestStreak,
      workoutsDone: (currentUser.workoutsDone || 0) + 1,
    }).filter((id) => !prevUnlockedCosmetics.has(id));
    if (nextUnlockedCosmetics.length > 0) {
      const firstNew = getStreakRewardById(nextUnlockedCosmetics[0]);
      if (firstNew) {
        pushToast(
          `🏅 ¡Nueva recompensa por constancia desbloqueada: ${firstNew.icon} ${firstNew.name}! Equípala en Guerrero.`
        );
      }
    }

    if (newLevel > prevLevel || evolved) {
      const delta = getLevelStatGainDelta(
        prevLevel,
        newLevel,
        prevStageObj.stageIndex,
        newStageObj.stageIndex
      );
      triggerLevelUpCelebration(
        newLevel,
        evolved,
        newStageObj.stageName,
        newStageObj.char.auraColor,
        currentUser.charId,
        prevStage,
        delta.hpGain,
        delta.atkGain
      );
    }

    const topMuscleEntry = Object.entries(muscleSetCounts)
      .filter(([m]) => m && m !== 'Cardio')
      .sort((a, b) => b[1] - a[1])[0];
    const topMuscle = topMuscleEntry ? topMuscleEntry[0] : '';
    const recentStrengthVols = (currentUser.history || [])
      .slice(-5)
      .map((h) => Math.max(0, Number(h.volume) || 0))
      .filter((v) => v > 0);
    const prevAvgVolume =
      recentStrengthVols.length > 0
        ? recentStrengthVols.reduce((acc, v) => acc + v, 0) /
          recentStrengthVols.length
        : 0;
    const durationMin = Math.max(1, Math.round(finalDurationMs / 60000));
    const isCircuit = Boolean(activeWorkout.circuitMode);

    const completionFeedback: WorkoutCompletionFeedback =
      buildEnrichedCompletionFeedback({
        user: currentUser,
        exercises: activeWorkout.exercises,
        completedSets,
        roundedVolume,
        durationMin,
        surpassedExerciseCount,
        oneRmRecordCount,
        heavySetsCount,
        highRepSetsCount,
        cardioSets,
        strengthSets,
        topMuscle,
        isCircuit,
        prevAvgVolume,
        streakCount: streakUpdate.nextStreak,
      });

    return {
      earnedXp,
      earnedCoins,
      baseVolumeXp,
      prBonusXp,
      prBonusSecondary,
      surpassedExerciseCount,
      completedSets,
      durationMs: finalDurationMs,
      prCount,
      oneRmRecordCount,
      totalVolume: roundedVolume,
      prevLevel,
      newLevel,
      evolved,
      stageName: newStageObj.stageName,
      charIcon: newStageObj.char.icon,
      auraColor: newStageObj.char.auraColor || '#FACC15',
      streakCount: streakUpdate.nextStreak,
      prevStreakCount: streakUpdate.prevStreak,
      pausedSundayToday: streakUpdate.pausedSundayToday,
      streakChest: null,
      bodegaChestGranted,
      bodegaStreakChestGranted: null,
      furyActivated: true,
      furyExpiresAt: nextFuryMode.expiresAt,
      furyAtkBonusPct: FURY_MODE_ATK_BONUS_PCT,
      salasBoostGranted: true,
      totalSalasBoostCharges,
      workoutName: activeWorkout.name,
      completionFeedback,
    };
  };

  const handleSaveRoutine = (routine: Routine) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const idx = u.routines.findIndex((r) => r.id === routine.id);
      const nextRoutines =
        idx >= 0
          ? u.routines.map((r, i) => (i === idx ? routine : r))
          : [routine, ...u.routines];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: { ...u, routines: nextRoutines },
        },
      };
    });
    pushToast('✅ Rutina guardada correctamente.');
  };

  const handleDeleteRoutine = (routineId: string) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routines: u.routines.filter((r) => r.id !== routineId),
          },
        },
      };
    });
  };

  const handleTogglePublishRoutine = (routineId: string) => {
    if (!currentUser) return;
    let nowPublished = false;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const nextRoutines = u.routines.map((r) => {
        if (r.id !== routineId) return r;
        nowPublished = !r.published;
        return { ...r, published: nowPublished, author: currentUser.username };
      });
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: { ...u, routines: nextRoutines },
        },
      };
    });
    pushToast(
      nowPublished
        ? '🌐 ¡Rutina publicada en la Comunidad!'
        : 'Rutina cambiada a privada.'
    );
  };

  const handleSetStoryRoutine = useCallback(
    (routineId: string) => {
      if (!currentUser) return;
      const target = currentUser.routines.find((r) => r.id === routineId);
      if (!target) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: { ...u, storyRoutineId: routineId },
          },
        };
      }, true);
      pushToast(`⭐ "${target.name}" fijada como Tu Rutina para Modo Historia.`);
    },
    [currentUser, pushToast, updateDb]
  );

  const handleAddGeneratedRoutines = (
    generated: Routine[],
    folderId?: string
  ) => {
    if (!currentUser) return;
    const withFolder = folderId
      ? generated.map((r) => ({ ...r, folderId }))
      : generated;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routines: [...withFolder, ...u.routines],
          },
        },
      };
    });
    pushToast(
      `🤖 ¡Se crearon ${generated.length} rutinas listas para entrenar!`
    );
  };

  const handleSaveFolder = (
    folder: RoutineFolder,
    selectedRoutineIds?: string[]
  ) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const existingFolders = u.routineFolders || [];
      const exists = existingFolders.some((f) => f.id === folder.id);
      const nextFolders = exists
        ? existingFolders.map((f) => (f.id === folder.id ? folder : f))
        : [folder, ...existingFolders];

      let nextRoutines = u.routines;
      if (Array.isArray(selectedRoutineIds)) {
        const selectedSet = new Set(selectedRoutineIds);
        nextRoutines = u.routines.map((r) => {
          if (selectedSet.has(r.id)) {
            return { ...r, folderId: folder.id };
          }
          if (r.folderId === folder.id) {
            const copy = { ...r };
            delete copy.folderId;
            return copy;
          }
          return r;
        });
      }

      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routineFolders: nextFolders,
            routines: nextRoutines,
          },
        },
      };
    });
    pushToast(`📁 Carpeta "${folder.name}" guardada.`);
  };

  const handleDeleteFolder = (folderId: string) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const nextFolders = (u.routineFolders || []).filter(
        (f) => f.id !== folderId
      );
      const nextRoutines = u.routines.map((r) => {
        if (r.folderId !== folderId) return r;
        const copy = { ...r };
        delete copy.folderId;
        return copy;
      });
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routineFolders: nextFolders,
            routines: nextRoutines,
          },
        },
      };
    });
    pushToast('Carpeta eliminada. Tus rutinas se conservaron.');
  };

  const handleMoveRoutineToFolder = (
    routineId: string,
    folderId: string | null
  ) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const nextRoutines = u.routines.map((r) => {
        if (r.id !== routineId) return r;
        if (!folderId) {
          const copy = { ...r };
          delete copy.folderId;
          return copy;
        }
        return { ...r, folderId };
      });
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routines: nextRoutines,
          },
        },
      };
    });
  };

  const handleSaveCustomExercise = (ex: ExerciseDef) => {
    if (!currentUser) return;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            customExercises: [...(u.customExercises || []), ex],
          },
        },
      };
    });
    pushToast(`✅ "${ex.name}" guardado en tu biblioteca.`);
  };

  const handleSaveExerciseNote = useCallback(
    (exId: string, rawNote: string) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextNotes: Record<string, string> = { ...(u.exerciseNotes || {}) };
        if (rawNote.trim().length === 0) {
          delete nextNotes[exId];
        } else {
          nextNotes[exId] = rawNote;
        }
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              exerciseNotes: nextNotes,
            },
          },
        };
      }, false);
    },
    [currentUser, updateDb]
  );


  const handleToggleFriend = (targetUsername: string) => {
    if (!currentUser) return;
    const exists = (currentUser.friends || []).includes(targetUsername);
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      const friends = u.friends || [];
      const nextFriends = exists
        ? friends.filter((f) => f !== targetUsername)
        : [...friends, targetUsername];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: { ...u, friends: nextFriends },
        },
      };
    }, true);
    pushToast(
      exists
        ? `Eliminaste a ${targetUsername} de tus amigos.`
        : `🤝 ¡${targetUsername} agregado como amigo!`
    );
  };

  const handleMarkFriendNotificationsRead = useCallback(
    (ids?: string[]) => {
      if (!currentUser) return;
      const idSet = ids ? new Set(ids) : null;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextNotifs = (u.friendNotifications || []).map((n) =>
          !idSet || idSet.has(n.id) ? { ...n, read: true } : n
        );
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: { ...u, friendNotifications: nextNotifs },
          },
        };
      }, false);
      void apiMarkFriendNotificationsRead(ids);
    },
    [currentUser, updateDb]
  );

  const handleAddFriendByName = (rawName: string) => {
    if (!currentUser) return;
    const resolved = resolveUsername(db.users, rawName.trim());
    if (!resolved || resolved === currentUser.username) {
      pushToast('Ingresa un usuario válido.');
      return;
    }
    if (!(currentUser.friends || []).includes(resolved)) {
      handleToggleFriend(resolved);
    } else {
      pushToast(`${resolved} ya está en tu lista de amigos.`);
    }
  };

  const handleCloneRoutine = (authorUsername: string, routineId: string) => {
    if (!currentUser) return;
    const author = db.users[authorUsername];
    const orig = author?.routines.find((r) => r.id === routineId);
    if (!orig) return;

    const cloned: Routine = {
      id: `clone_${Date.now()}`,
      name: `${orig.name} (Copia)`,
      published: false,
      author: authorUsername,
      likes: 0,
      exercises: JSON.parse(JSON.stringify(orig.exercises)),
    };
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            routines: [cloned, ...u.routines],
          },
        },
      };
    });
    pushToast(`📥 "${orig.name}" añadida a tus rutinas en Entrenar.`);
  };

  const handleToggleGroup = (groupId: string) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const isMember = g.members.includes(currentUser.username);
        return {
          ...g,
          members: isMember
            ? g.members.filter((m) => m !== currentUser.username)
            : [...g.members, currentUser.username],
        };
      }),
    }));
    void apiToggleGroup(groupId).then((groups) => {
      if (groups) {
        setDb((prev) => ({ ...prev, groups }));
      }
    });
  };

  const handleCreateGroup = (name: string, desc: string) => {
    if (!currentUser) return;
    void apiCreateGroup(name, desc).then((groups) => {
      if (groups) {
        setDb((prev) => ({ ...prev, groups }));
      }
    });
    pushToast(`⚔️ Grupo "${name}" creado.`);
  };

  const handleUpdateStory = useCallback(
    (nextStory: StoryProgress) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: { ...u, story: nextStory },
          },
        };
      }, true);
    },
    [currentUser, updateDb]
  );

  const handleCompleteStoryChapter = useCallback(
    (
      chapter: StoryChapter,
      options?: { rewardMultiplier?: number }
    ): {
      rewarded: boolean;
      coinsEarned: number;
      secondaryEarned: number;
      standardChest?: ChestRewardSummary | null;
      sagaChest?: ChestRewardSummary | null;
      bodegaStandardChest?: BodegaChestItem | null;
      bodegaSagaChest?: BodegaChestItem | null;
    } => {
      if (!currentUser) {
        return {
          rewarded: false,
          coinsEarned: 0,
          secondaryEarned: 0,
          standardChest: null,
          sagaChest: null,
        };
      }
      const latestUser = latestDbRef.current.users[currentUser.username] || currentUser;
      const currStory: StoryProgress = latestUser.story || {
        completedChapters: [],
        choices: {},
        currentChapterId: null,
        currentNodeIndex: 0,
        alignment: { honor: 0, fury: 0, strategy: 0 },
        claimedRewards: [],
        lastChapterCompletedAt: null,
      };

      const alreadyCompleted = currStory.completedChapters.includes(chapter.id);
      if (alreadyCompleted) {
        updateDb((prev) => {
          const u = prev.users[currentUser.username];
          if (!u) return prev;
          return {
            ...prev,
            users: {
              ...prev.users,
              [currentUser.username]: {
                ...u,
                story: {
                  ...currStory,
                  currentChapterId: null,
                  currentNodeIndex: 0,
                },
              },
            },
          };
        }, true);
        return {
          rewarded: false,
          coinsEarned: 0,
          secondaryEarned: 0,
          standardChest: null,
          sagaChest: null,
        };
      }

      const daily = getStoryDailyStatus(currStory.lastChapterCompletedAt);
      if (!daily.canCompleteNewChapter) {
        pushToast('⏳ Ya completaste tu capítulo diario. Vuelve mañana para desbloquear el siguiente.');
        return {
          rewarded: false,
          coinsEarned: 0,
          secondaryEarned: 0,
          standardChest: null,
          sagaChest: null,
        };
      }

      const nowIso = new Date().toISOString();
      const prevLevel = getLevelInfo(latestUser.xp).level;
      const prevStageObj = getActiveCharacterStage(latestUser);
      const prevStage = prevStageObj.stageName;
      const rewardMult = Math.max(1, Math.min(2, Number(options?.rewardMultiplier ?? 1)));
      const effectiveXpReward = Math.round(chapter.xpReward * rewardMult);
      const nextXp = latestUser.xp + effectiveXpReward;
      const newLevel = getLevelInfo(nextXp).level;
      const newStageObj = getActiveCharacterStage({ ...latestUser, xp: nextXp });
      const evolved = newStageObj.stageName !== prevStage;
      const coinsEarned = Math.round(computeStoryCoinReward(chapter.number) * rewardMult);
      const secondaryEarned = Math.round(
        computeStorySecondaryReward(chapter.number) * rewardMult
      );

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const baseStory = u.story || currStory;
        const nextUser: UserProfile = {
          ...u,
          xp: u.xp + effectiveXpReward,
          coins: Math.max(0, Number(u.coins || 0)) + coinsEarned,
          secondaryCoins:
            Math.max(0, Number(u.secondaryCoins || 0)) + secondaryEarned,
          story: {
            ...baseStory,
            completedChapters: baseStory.completedChapters.includes(chapter.id)
              ? baseStory.completedChapters
              : [...baseStory.completedChapters, chapter.id],
            claimedRewards: baseStory.claimedRewards.includes(chapter.id)
              ? baseStory.claimedRewards
              : [...baseStory.claimedRewards, chapter.id],
            lastChapterCompletedAt: nowIso,
            currentChapterId: null,
            currentNodeIndex: 0,
          },
        };
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);

      if (newLevel > prevLevel || evolved) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          newLevel,
          prevStageObj.stageIndex,
          newStageObj.stageIndex
        );
        triggerLevelUpCelebration(
          newLevel,
          evolved,
          newStageObj.stageName,
          newStageObj.char.auraColor,
          latestUser.charId,
          prevStage,
          delta.hpGain,
          delta.atkGain
        );
      }

      pushToast(
        newLevel > prevLevel
          ? `🔥 ¡Cap. ${chapter.number} completado! +${chapter.xpReward} XP · +${coinsEarned} monedas · ¡Nivel ${newLevel}!`
          : `🏆 ¡Cap. ${chapter.number} completado! +${chapter.xpReward} XP · +${coinsEarned} monedas · ${SECONDARY_CURRENCY_ICON} +${secondaryEarned}.`
      );
      return {
        rewarded: true,
        coinsEarned,
        secondaryEarned,
        standardChest: null,
        sagaChest: null,
        bodegaStandardChest: null,
        bodegaSagaChest: null,
      };
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const handleRoomTowerCleared = useCallback(
    (
      clearedRoom: number,
      sagaId = 'saga_01_konoha',
      rewardMult = 1
    ): RoomClearRewardResult => {
      if (!currentUser) {
        return {
          totalSecondaryEarned: 0,
          baseSecondary: 0,
          firstBossBonus: 0,
          isBossRoom: false,
          isFirstBossMilestone: false,
          isNewBestFloor: false,
          nextBestFloor: 0,
          nextBossMilestones: [],
          milestoneChest: null,
          bodegaMilestoneChest: null,
          zeniEarned: 0,
        };
      }
      const latestUser = latestDbRef.current.users[currentUser.username] || currentUser;
      const calc = computeRoomClearSecondaryReward(
        latestUser,
        clearedRoom,
        sagaId,
        rewardMult
      );
      const sagaObj = getSagaById(sagaId);
      const bodegaMilestoneChest = claimRecord25MilestoneChest(latestUser, {
        mode: 'salas',
        clearedWave: clearedRoom,
        sagaTitle: sagaObj.shortTitle,
      }).chest;
      const bossMilestoneDrop =
        clearedRoom > 0 && clearedRoom % 25 === 0
          ? rollTwentyFiveWaveBossDrop(clearedRoom, latestUser)
          : null;
      const dmRes = progressDailyMissions(currentUser.username, {
        salasWaves: 1,
        bossesOrPrs: calc.isBossRoom ? 1 : 0,
      });

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const milestoneClaim = claimRecord25MilestoneChest(u, {
          mode: 'salas',
          clearedWave: clearedRoom,
          sagaTitle: sagaObj.shortTitle,
        });
        const freshCalc = computeRoomClearSecondaryReward(
          u,
          clearedRoom,
          sagaId,
          rewardMult
        );
        const ownedList = getOwnedAccessoryIds(u);
        const ownedSet = new Set(ownedList);
        let nextOwnedAccessories = ownedList;
        let nextDupMap = { ...(u.accessoryDuplicates || {}) };
        let nextIndicators: NewContentIndicators = {
          ...(u.newContentIndicators || {}),
        };

        if (bossMilestoneDrop) {
          const dropId = bossMilestoneDrop.accessory.id;
          if (!ownedSet.has(dropId)) {
            nextOwnedAccessories = [...ownedList, dropId];
            nextIndicators = {
              ...nextIndicators,
              accessories: Array.from(
                new Set([...(nextIndicators.accessories || []), dropId])
              ),
            };
          } else {
            const curMastery = Math.max(0, Math.floor(Number(nextDupMap[dropId] || 0)));
            nextDupMap = {
              ...nextDupMap,
              [dropId]: Math.min(ACCESSORY_MAX_MASTERY, curMastery + 1),
            };
          }
        }

        const roomZeniGain = computeBattlePassZeniReward({
          clearedFloorOrRoom: clearedRoom,
          mode: 'salas',
          rewardMult,
        });
        const bpRes = addBattlePassZeni(u, roomZeniGain);

        const nextUser: UserProfile = {
          ...milestoneClaim.user,
          xp: Math.max(0, Number(u.xp || 0)) + dmRes.totalRewardXp,
          coins: Math.max(0, Number(u.coins || 0)) + dmRes.totalRewardCoins,
          secondaryCoins:
            Math.max(0, Number(u.secondaryCoins || 0)) +
            freshCalc.totalSecondaryEarned +
            (bossMilestoneDrop?.bonusSecondary || 0) +
            dmRes.totalRewardSecondary,
          roomBestFloor: freshCalc.nextBestFloor,
          roomBossMilestonesDefeated: freshCalc.nextBossMilestones,
          roomSagaProgress: freshCalc.nextSagaProgress,
          ownedAccessories: nextOwnedAccessories,
          accessoryDuplicates: nextDupMap,
          newContentIndicators: nextIndicators,
          battlePass: bpRes.nextState,
        };
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);

      const salasZeniEarned = computeBattlePassZeniReward({
        clearedFloorOrRoom: clearedRoom,
        mode: 'salas',
        rewardMult,
      });
      const salasBpPreview = addBattlePassZeni(latestUser, salasZeniEarned);
      if (salasBpPreview.unlockedNewTier) {
        const unlockedTier = Math.min(
          BATTLE_PASS_MAX_TIER,
          Math.floor(salasBpPreview.nextState.zeniXp / BATTLE_PASS_XP_PER_TIER)
        );
        pushToast(
          `🏆 ¡Pase de Batalla Nivel ${unlockedTier} desbloqueado! (${BATTLE_PASS_TOKEN_ICON} +${salasZeniEarned} ${BATTLE_PASS_TOKEN_NAME}).`
        );
      } else if (salasZeniEarned > 0 && clearedRoom % 5 === 0) {
        pushToast(
          `${BATTLE_PASS_TOKEN_ICON} +${salasZeniEarned} ${BATTLE_PASS_TOKEN_NAME} para tu Pase de Batalla (Sala ${clearedRoom}).`
        );
      }

      if (bodegaMilestoneChest || bossMilestoneDrop) {
        playShopCoinSound('buy');
      }

      if (bossMilestoneDrop) {
        pushToast(
          bossMilestoneDrop.isDuplicate
            ? `💎 ¡Botín de Jefe (${clearedRoom})! ${bossMilestoneDrop.accessory.icon} ${bossMilestoneDrop.accessory.name} [${bossMilestoneDrop.accessory.rarity}] → Maestría Nv.${bossMilestoneDrop.masteryLevel} (+${bossMilestoneDrop.bonusSecondary} ${SECONDARY_CURRENCY_ICON})`
            : `💎 ¡Botín garantizado de Jefe (${clearedRoom})! ${bossMilestoneDrop.accessory.icon} ${bossMilestoneDrop.accessory.name} [${bossMilestoneDrop.accessory.rarity}]`
        );
      }

      if (dmRes.newlyCompleted.length > 0) {
        const titles = dmRes.newlyCompleted.map((m) => `${m.icon} ${m.title}`).join(' · ');
        pushToast(
          `🎯 Misión diaria (${titles}): ${SECONDARY_CURRENCY_ICON} +${dmRes.totalRewardSecondary}, +${dmRes.totalRewardCoins} monedas`
        );
      }

      if (calc.sagaCompletedNow) {
        pushToast(
          calc.unlockedNextSagaTitle
            ? `🏆 ¡Saga 100/100 completada! Desbloqueaste ${calc.unlockedNextSagaTitle} (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}).`
            : `👑 ¡Completaste la Saga Final al 100%! (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}).`
        );
      } else if (bodegaMilestoneChest) {
        const meta = BODEGA_CHEST_META[bodegaMilestoneChest.kind];
        pushToast(
          `🎁 ¡Hito Sala ${clearedRoom}! Se guardó ${meta.badgeIcon} ${meta.name} en tu Bodega.`
        );
      } else if (calc.newlyUnlockedCheckpoint) {
        pushToast(
          `🚩 ¡Checkpoint Sala ${calc.newlyUnlockedCheckpoint} desbloqueado! (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned} ${SECONDARY_CURRENCY_NAME}).`
        );
      } else if (calc.isFirstBossMilestone) {
        pushToast(
          `👑 ¡Hito Sala ${clearedRoom}! Jefe derrotado por primera vez: ${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned} ${SECONDARY_CURRENCY_NAME}.`
        );
      } else if (calc.isNewBestFloor && clearedRoom > 1) {
        pushToast(
          `🏆 ¡Nuevo récord en Salas: Sala ${clearedRoom}! ${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned} ${SECONDARY_CURRENCY_NAME}.`
        );
      }

      return {
        ...calc,
        milestoneChest: null,
        bodegaMilestoneChest,
        bossMilestoneDrop,
        zeniEarned: salasZeniEarned,
      };
    },
    [currentUser, pushToast, updateDb]
  );

  const handleConsumeSalasWorkoutBoost = useCallback((): boolean => {
    if (!currentUser) return false;
    const latestUser =
      latestDbRef.current.users[currentUser.username] || currentUser;
    const charges = Math.max(0, Number(latestUser.salasWorkoutBoost?.charges || 0));
    if (charges <= 0) return false;

    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      if (!u) return prev;
      const curCharges = Math.max(0, Number(u.salasWorkoutBoost?.charges || 0));
      if (curCharges <= 0) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            salasWorkoutBoost: {
              ...(u.salasWorkoutBoost || {
                charges: 0,
                lastWorkoutDate: new Date().toISOString(),
              }),
              charges: Math.max(0, curCharges - 1),
            },
          },
        },
      };
    }, true);
    return true;
  }, [currentUser, updateDb]);

  const handleAwardTowerRunChest = useCallback(
    (
      clearedRooms: number,
      sagaId: string,
      _reason: 'end' | 'exit',
      sourceMode: 'salas' | 'torre' = 'salas'
    ): RunAwardedChestResult | null => {
      if (!currentUser || clearedRooms <= 0) return null;
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      const sagaTitle = getSagaById(sagaId).shortTitle;
      const preview = claimFirstRunModeChest(latestUser, {
        mode: sourceMode,
        clearedRooms,
        sagaTitle,
      });
      if (!preview.chest) {
        return null;
      }
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const claim = claimFirstRunModeChest(u, {
          mode: sourceMode,
          clearedRooms,
          sagaTitle,
        });
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: claim.user,
          },
        };
      }, true);
      playShopCoinSound('buy');
      const meta = BODEGA_CHEST_META[preview.chest.kind];
      pushToast(`🎁 ¡${meta.badgeIcon} ${meta.name} guardado en tu Bodega!`);
      return { summary: null, bodegaChest: preview.chest };
    },
    [currentUser, pushToast, updateDb]
  );

  const handleDiscoverRoomCodex = useCallback(
    (upgradeIds: string[], synergyIds: string[]) => {
      if (!currentUser) return;
      if (upgradeIds.length === 0 && synergyIds.length === 0) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const prevUpgrades = new Set(u.discoveredRoomUpgrades || []);
        const prevSynergies = new Set(u.discoveredRoomSynergies || []);
        let changed = false;
        for (const id of upgradeIds) {
          if (id && !prevUpgrades.has(id)) {
            prevUpgrades.add(id);
            changed = true;
          }
        }
        for (const id of synergyIds) {
          if (id && !prevSynergies.has(id)) {
            prevSynergies.add(id);
            changed = true;
          }
        }
        if (!changed) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              discoveredRoomUpgrades: Array.from(prevUpgrades),
              discoveredRoomSynergies: Array.from(prevSynergies),
            },
          },
        };
      }, true);
    },
    [currentUser, updateDb]
  );

  const handleAwardRunMissionReward = useCallback(
    (reward: RunMissionRewardPayload) => {
      if (!currentUser) return;
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      const prevLevel = getLevelInfo(latestUser.xp).level;
      const prevStage = getActiveCharacterStage(latestUser);
      const nextXp = (latestUser.xp || 0) + Math.max(0, reward.xp);
      const newLevel = getLevelInfo(nextXp).level;
      const newStageObj = getActiveCharacterStage({ ...latestUser, xp: nextXp });
      const evolved = newStageObj.stageName !== prevStage.stageName;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              coins: Math.max(0, Number(u.coins || 0)) + Math.max(0, reward.coins),
              secondaryCoins:
                Math.max(0, Number(u.secondaryCoins || 0)) +
                Math.max(0, reward.secondary),
              xp: (u.xp || 0) + Math.max(0, reward.xp),
            },
          },
        };
      }, true);

      playShopCoinSound('buy');
      pushToast(
        `🎯 ¡Misión "${reward.title}" cumplida! +${reward.coins} monedas · ${SECONDARY_CURRENCY_ICON} +${reward.secondary} · +${reward.xp} XP.`
      );
      if (newLevel > prevLevel || evolved) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          newLevel,
          prevStage.stageIndex,
          newStageObj.stageIndex
        );
        triggerLevelUpCelebration(
          newLevel,
          evolved,
          newStageObj.stageName,
          newStageObj.char.auraColor,
          latestUser.charId,
          prevStage.stageName,
          delta.hpGain,
          delta.atkGain
        );
      }
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const handleAcknowledgeNewContent = useCallback(
    (kind: keyof NewContentIndicators) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u || !u.newContentIndicators?.[kind]?.length) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              newContentIndicators: {
                ...u.newContentIndicators,
                [kind]: [],
              },
            },
          },
        };
      }, true);
    },
    [currentUser, updateDb]
  );

  const handleTowerAscentFloorCleared = useCallback(
    (
      clearedFloor: number,
      sagaId = 'saga_01_konoha',
      rewardMult = 1,
      clearedOnTime = false
    ): TowerFloorClearResult => {
      if (!currentUser) {
        return {
          totalSecondaryEarned: 0,
          baseSecondary: 0,
          firstBossBonus: 0,
          isBossRoom: false,
          isFirstBossMilestone: false,
          isNewBestFloor: false,
          nextBestFloor: 0,
          nextBossMilestones: [],
          milestoneChest: null,
          bodegaMilestoneChest: null,
          xpEarned: 0,
          coinsEarned: 0,
          towerCompletedNow: false,
          blockCompletedNow: false,
          zeniEarned: 0,
        };
      }
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      const calc = computeTowerFloorClearReward(
        latestUser,
        clearedFloor,
        sagaId,
        rewardMult,
        clearedOnTime
      );
      const localDateKey = toShopLocalDateKey(new Date());
      const coinRes = computeSurvivalCoinReward(
        latestUser,
        clearedFloor,
        calc.isNewBestFloor,
        localDateKey
      );
      const sagaObj = getSagaById(sagaId);
      const bodegaMilestoneChest = claimRecord25MilestoneChest(latestUser, {
        mode: 'torre',
        clearedWave: clearedFloor,
        sagaTitle: sagaObj.shortTitle,
      }).chest;
      const bossMilestoneDrop =
        clearedFloor > 0 && clearedFloor % 25 === 0
          ? rollTwentyFiveWaveBossDrop(clearedFloor, latestUser)
          : null;
      const dmRes = progressDailyMissions(currentUser.username, {
        salasWaves: 1,
        bossesOrPrs: calc.isBossRoom ? 1 : 0,
      });

      const prevLevel = getLevelInfo(latestUser.xp).level;
      const prevStageObj = getActiveCharacterStage(latestUser);
      const prevStage = prevStageObj.stageName;
      const nextXp =
        Math.max(0, Number(latestUser.xp || 0)) +
        calc.xpEarned +
        dmRes.totalRewardXp;
      const newLevel = getLevelInfo(nextXp).level;
      const newStageObj = getActiveCharacterStage({ ...latestUser, xp: nextXp });
      const evolved = newStageObj.stageName !== prevStage;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const milestoneClaim = claimRecord25MilestoneChest(u, {
          mode: 'torre',
          clearedWave: clearedFloor,
          sagaTitle: sagaObj.shortTitle,
        });
        const freshCalc = computeTowerFloorClearReward(
          u,
          clearedFloor,
          sagaId,
          rewardMult,
          clearedOnTime
        );
        const latestCoinRes = computeSurvivalCoinReward(
          u,
          clearedFloor,
          freshCalc.isNewBestFloor,
          localDateKey
        );
        const ownedList = getOwnedAccessoryIds(u);
        const ownedSet = new Set(ownedList);
        let nextOwnedAccessories = ownedList;
        let nextDupMap = { ...(u.accessoryDuplicates || {}) };
        let nextIndicators: NewContentIndicators = {
          ...(u.newContentIndicators || {}),
        };

        if (bossMilestoneDrop) {
          const dropId = bossMilestoneDrop.accessory.id;
          if (!ownedSet.has(dropId)) {
            nextOwnedAccessories = [...ownedList, dropId];
            nextIndicators = {
              ...nextIndicators,
              accessories: Array.from(
                new Set([...(nextIndicators.accessories || []), dropId])
              ),
            };
          } else {
            const curMastery = Math.max(
              0,
              Math.floor(Number(nextDupMap[dropId] || 0))
            );
            nextDupMap = {
              ...nextDupMap,
              [dropId]: Math.min(ACCESSORY_MAX_MASTERY, curMastery + 1),
            };
          }
        }

        const prevTowerBest = Math.max(
          Number(u.towerBestFloor || 0),
          Number(u.survivalBestWave || 0),
          freshCalc.nextBestFloor
        );

        const towerZeniGain = computeBattlePassZeniReward({
          clearedFloorOrRoom: clearedFloor,
          mode: 'torre',
          rewardMult,
        });
        const bpTowerRes = addBattlePassZeni(u, towerZeniGain);

        const nextUser: UserProfile = {
          ...milestoneClaim.user,
          xp:
            Math.max(0, Number(u.xp || 0)) +
            freshCalc.xpEarned +
            dmRes.totalRewardXp,
          coins:
            Math.max(0, Number(u.coins || 0)) +
            latestCoinRes.coinsEarned +
            dmRes.totalRewardCoins,
          secondaryCoins:
            Math.max(0, Number(u.secondaryCoins || 0)) +
            freshCalc.totalSecondaryEarned +
            (bossMilestoneDrop?.bonusSecondary || 0) +
            dmRes.totalRewardSecondary,
          survivalDailyCoins: latestCoinRes.nextTracker,
          towerBestFloor: prevTowerBest,
          survivalBestWave: prevTowerBest,
          towerSagaProgress: freshCalc.nextTowerProgress,
          ownedAccessories: nextOwnedAccessories,
          accessoryDuplicates: nextDupMap,
          newContentIndicators: nextIndicators,
          battlePass: bpTowerRes.nextState,
        };
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);

      const torreZeniEarned = computeBattlePassZeniReward({
        clearedFloorOrRoom: clearedFloor,
        mode: 'torre',
        rewardMult,
      });
      const torreBpPreview = addBattlePassZeni(latestUser, torreZeniEarned);
      if (torreBpPreview.unlockedNewTier) {
        const unlockedTier = Math.min(
          BATTLE_PASS_MAX_TIER,
          Math.floor(torreBpPreview.nextState.zeniXp / BATTLE_PASS_XP_PER_TIER)
        );
        pushToast(
          `🏆 ¡Pase de Batalla Nivel ${unlockedTier} desbloqueado! (${BATTLE_PASS_TOKEN_ICON} +${torreZeniEarned} ${BATTLE_PASS_TOKEN_NAME}).`
        );
      } else if (torreZeniEarned > 0 && clearedFloor % 5 === 0) {
        pushToast(
          `${BATTLE_PASS_TOKEN_ICON} +${torreZeniEarned} ${BATTLE_PASS_TOKEN_NAME} para tu Pase de Batalla (Piso ${clearedFloor}).`
        );
      }

      if (bodegaMilestoneChest || bossMilestoneDrop) {
        playShopCoinSound('buy');
      }
      if (bossMilestoneDrop) {
        pushToast(
          bossMilestoneDrop.isDuplicate
            ? `💎 ¡Botín Torre (${clearedFloor})! ${bossMilestoneDrop.accessory.icon} ${bossMilestoneDrop.accessory.name} → Maestría Nv.${bossMilestoneDrop.masteryLevel} (+${bossMilestoneDrop.bonusSecondary} ${SECONDARY_CURRENCY_ICON})`
            : `💎 ¡Botín de Torre (${clearedFloor})! ${bossMilestoneDrop.accessory.icon} ${bossMilestoneDrop.accessory.name} [${bossMilestoneDrop.accessory.rarity}]`
        );
      }
      if (dmRes.newlyCompleted.length > 0) {
        const titles = dmRes.newlyCompleted
          .map((m) => `${m.icon} ${m.title}`)
          .join(' · ');
        pushToast(
          `🎯 Misión diaria (${titles}): ${SECONDARY_CURRENCY_ICON} +${dmRes.totalRewardSecondary}, +${dmRes.totalRewardCoins} monedas`
        );
      }
      if (calc.sagaCompletedNow) {
        pushToast(
          calc.unlockedNextSagaTitle
            ? `🏰 ¡Torre 100/100 conquistada! Desbloqueaste ${calc.unlockedNextSagaTitle} (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}).`
            : `👑 ¡Conquistaste la Torre Final al 100%! (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}).`
        );
      } else if (bodegaMilestoneChest) {
        const meta = BODEGA_CHEST_META[bodegaMilestoneChest.kind];
        pushToast(
          `🏰 ¡Torre Piso ${clearedFloor} conquistado! ${meta.badgeIcon} ${meta.name} guardado en Bodega.`
        );
      } else if (calc.newlyUnlockedCheckpoint) {
        pushToast(
          `🚩 ¡Checkpoint Torre Piso ${calc.newlyUnlockedCheckpoint} desbloqueado! (${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}).`
        );
      } else if (calc.isNewBestFloor && clearedFloor > 1) {
        pushToast(
          `🏆 ¡Nuevo récord Torre: Piso ${clearedFloor}! +${calc.xpEarned} XP · ${SECONDARY_CURRENCY_ICON} +${calc.totalSecondaryEarned}.`
        );
      }

      if (calc.isNewBestFloor && (newLevel > prevLevel || evolved)) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          newLevel,
          prevStageObj.stageIndex,
          newStageObj.stageIndex
        );
        triggerLevelUpCelebration(
          newLevel,
          evolved,
          newStageObj.stageName,
          newStageObj.char.auraColor,
          latestUser.charId,
          prevStage,
          delta.hpGain,
          delta.atkGain
        );
      }

      return {
        ...calc,
        coinsEarned: coinRes.coinsEarned,
        milestoneChest: null,
        bodegaMilestoneChest,
        bossMilestoneDrop,
        zeniEarned: torreZeniEarned,
      };
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const handleBuyShopItem = useCallback(
    (itemId: string) => {
      if (!currentUser) return;
      const dateKey = toShopLocalDateKey(new Date());
      const res = buyShopItemTransaction(currentUser, itemId, dateKey);
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No se pudo completar la compra.');
        return;
      }
      playShopCoinSound('buy');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const freshRes = buyShopItemTransaction(u, itemId, dateKey);
        if (!freshRes.ok || !freshRes.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: freshRes.user,
          },
        };
      }, true);
      const itemName = getShopItemById(itemId)?.name || 'Objeto';
      pushToast(
        `🪙 Compraste "${itemName}". Saldo: ${res.balanceBefore} → ${res.balanceAfter} monedas.`
      );
    },
    [currentUser, pushToast, updateDb]
  );

  const handleBuyShopCharacter = useCallback(
    (charId: string) => {
      if (!currentUser) return;
      const dateKey = toShopLocalDateKey(new Date());
      const res = buyShopCharacterTransaction(currentUser, charId, dateKey);
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No se pudo desbloquear este guerrero.');
        return;
      }
      playShopCoinSound('buy');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const freshRes = buyShopCharacterTransaction(u, charId, dateKey);
        if (!freshRes.ok || !freshRes.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: freshRes.user,
          },
        };
      }, true);
      const ch = getCharacterById(charId);
      pushToast(
        `⚡ ¡${ch.name} desbloqueado en Fase 1 (${ch.stages[0]?.phase || 'Base'})! Saldo: ${res.balanceBefore} → ${res.balanceAfter}.`
      );
    },
    [currentUser, pushToast, updateDb]
  );

  const handleClaimBattlePassTier = useCallback(
    (tierNumber: number) => {
      if (!currentUser) return;
      const activeSeason = getActiveBattlePassSeason();
      const tierDef = activeSeason.tiers.find((t) => t.tier === tierNumber);
      if (!tierDef || tierNumber < 1 || tierNumber > BATTLE_PASS_MAX_TIER) return;

      const summaryParts: string[] = [];
      let didClaim = false;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const bp = normalizeBattlePassState(u.battlePass);
        if (bp.zeniXp < tierDef.zeniRequired) return prev;
        if (bp.claimedTiers.includes(tierDef.tier)) return prev;

        didClaim = true;
        let nextCoins = Math.max(0, Number(u.coins || 0));
        let nextBerries = Math.max(0, Number(u.secondaryCoins || 0));
        const nextInv = [...(u.inventory || [])];
        const nextPets = [...(u.ownedPets || [])];
        const nextPetDup = { ...(u.petDuplicates || {}) };
        const nextAcc = [...getOwnedAccessoryIds(u)];
        const nextAccDup = { ...(u.accessoryDuplicates || {}) };
        const nextUnlockedChars = [...getUnlockedCharacterIds(u)];
        const nextCharOffsets = { ...(u.charXpOffsets || {}) };
        const nextChests = [...(u.bodegaChests || [])];

        for (const r of tierDef.rewards) {
          if (r.kind === 'coins') {
            nextCoins += Math.max(0, r.qty || 0);
            summaryParts.push(`+${r.qty} 🪙`);
          } else if (r.kind === 'berries') {
            nextBerries += Math.max(0, r.qty || 0);
            summaryParts.push(`+${r.qty} ${SECONDARY_CURRENCY_ICON}`);
          } else if (r.kind === 'item' && r.id) {
            const qty = Math.max(1, r.qty || 1);
            const idx = nextInv.findIndex((e) => e.itemId === r.id);
            const def = getShopItemById(r.id);
            if (idx >= 0) {
              nextInv[idx] = {
                ...nextInv[idx],
                quantity: (nextInv[idx].quantity || 0) + qty,
              };
            } else {
              nextInv.push({
                itemId: r.id,
                quantity: qty,
                lastBuyPrice: def?.price || 50,
              });
            }
            summaryParts.push(`${r.icon} ${r.label}`);
          } else if (r.kind === 'chest' && isValidBodegaChestKind(r.id)) {
            nextChests.push(
              createBodegaChestItem({
                kind: r.id,
                origin: `Pase de Batalla · Nivel ${tierDef.tier}`,
                milestoneValue: tierDef.tier,
              })
            );
            summaryParts.push(`${r.icon} ${r.label}`);
          } else if (r.kind === 'pet' && r.id) {
            if (!nextPets.includes(r.id)) {
              nextPets.push(r.id);
              summaryParts.push(`${r.icon} ${r.label}`);
            } else {
              nextPetDup[r.id] = (nextPetDup[r.id] || 0) + 1;
              nextBerries += 120;
              nextCoins += 200;
              summaryParts.push(`Duplicado mascota (+120 ${SECONDARY_CURRENCY_ICON}, +200 🪙)`);
            }
          } else if (r.kind === 'accessory' && r.id) {
            if (!nextAcc.includes(r.id)) {
              nextAcc.push(r.id);
              summaryParts.push(`${r.icon} ${r.label}`);
            } else {
              nextAccDup[r.id] = Math.min(
                ACCESSORY_MAX_MASTERY,
                (nextAccDup[r.id] || 0) + 1
              );
              nextBerries += 140;
              summaryParts.push(`+1 Maestría ${r.label}`);
            }
          } else if (r.kind === 'character' && r.id) {
            if (!nextUnlockedChars.includes(r.id)) {
              nextUnlockedChars.push(r.id);
              nextCharOffsets[r.id] = Math.max(0, Number(u.xp || 0));
              summaryParts.push(`${r.icon} ${r.label}`);
            } else {
              nextCoins += 350;
              nextBerries += 180;
              summaryParts.push(`Duplicado guerrero (+350 🪙, +180 ${SECONDARY_CURRENCY_ICON})`);
            }
          }
        }

        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              coins: nextCoins,
              secondaryCoins: nextBerries,
              inventory: nextInv,
              ownedPets: nextPets,
              petDuplicates: nextPetDup,
              ownedAccessories: nextAcc,
              accessoryDuplicates: nextAccDup,
              unlockedChars: nextUnlockedChars,
              charXpOffsets: nextCharOffsets,
              bodegaChests: nextChests,
              battlePass: {
                ...bp,
                claimedTiers: [...bp.claimedTiers, tierDef.tier].sort((a, b) => a - b),
                lastUpdatedAt: new Date().toISOString(),
              },
            },
          },
        };
      }, true);

      if (didClaim) {
        playShopCoinSound('buy');
        pushAchievementToast(
          `Pase de Batalla · Nivel ${tierDef.tier}`,
          summaryParts.join(' · ') || tierDef.headline,
          'Recompensa reclamada'
        );
      }
    },
    [currentUser, pushAchievementToast, updateDb]
  );

  const handleClaimAllBattlePassTiers = useCallback(() => {
    if (!currentUser) return;
    const activeSeason = getActiveBattlePassSeason();
    let totalCoins = 0;
    let totalBerries = 0;
    let totalItems = 0;
    let totalChests = 0;
    let totalPets = 0;
    let totalAcc = 0;
    let totalChars = 0;
    let claimedCount = 0;

    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      if (!u) return prev;
      const bp = normalizeBattlePassState(u.battlePass);
      const claimedSet = new Set(bp.claimedTiers);
      const claimable = activeSeason.tiers.filter(
        (t) => bp.zeniXp >= t.zeniRequired && !claimedSet.has(t.tier)
      );
      if (claimable.length === 0) return prev;

      claimedCount = claimable.length;
      let nextCoins = Math.max(0, Number(u.coins || 0));
      let nextBerries = Math.max(0, Number(u.secondaryCoins || 0));
      const nextInv = [...(u.inventory || [])];
      const nextPets = [...(u.ownedPets || [])];
      const nextPetDup = { ...(u.petDuplicates || {}) };
      const nextAcc = [...getOwnedAccessoryIds(u)];
      const nextAccDup = { ...(u.accessoryDuplicates || {}) };
      const nextUnlockedChars = [...getUnlockedCharacterIds(u)];
      const nextCharOffsets = { ...(u.charXpOffsets || {}) };
      const nextChests = [...(u.bodegaChests || [])];
      const nextClaimed = new Set(bp.claimedTiers);

      for (const tierDef of claimable) {
        nextClaimed.add(tierDef.tier);
        for (const r of tierDef.rewards) {
          if (r.kind === 'coins') {
            const amt = Math.max(0, r.qty || 0);
            nextCoins += amt;
            totalCoins += amt;
          } else if (r.kind === 'berries') {
            const amt = Math.max(0, r.qty || 0);
            nextBerries += amt;
            totalBerries += amt;
          } else if (r.kind === 'item' && r.id) {
            const qty = Math.max(1, r.qty || 1);
            totalItems += qty;
            const idx = nextInv.findIndex((e) => e.itemId === r.id);
            const def = getShopItemById(r.id);
            if (idx >= 0) {
              nextInv[idx] = {
                ...nextInv[idx],
                quantity: (nextInv[idx].quantity || 0) + qty,
              };
            } else {
              nextInv.push({
                itemId: r.id,
                quantity: qty,
                lastBuyPrice: def?.price || 50,
              });
            }
          } else if (r.kind === 'chest' && isValidBodegaChestKind(r.id)) {
            totalChests += 1;
            nextChests.push(
              createBodegaChestItem({
                kind: r.id,
                origin: `Pase de Batalla · Nivel ${tierDef.tier}`,
                milestoneValue: tierDef.tier,
              })
            );
          } else if (r.kind === 'pet' && r.id) {
            if (!nextPets.includes(r.id)) {
              nextPets.push(r.id);
              totalPets += 1;
            } else {
              nextPetDup[r.id] = (nextPetDup[r.id] || 0) + 1;
              nextBerries += 120;
              nextCoins += 200;
              totalBerries += 120;
              totalCoins += 200;
            }
          } else if (r.kind === 'accessory' && r.id) {
            if (!nextAcc.includes(r.id)) {
              nextAcc.push(r.id);
              totalAcc += 1;
            } else {
              nextAccDup[r.id] = Math.min(
                ACCESSORY_MAX_MASTERY,
                (nextAccDup[r.id] || 0) + 1
              );
              nextBerries += 140;
              totalBerries += 140;
            }
          } else if (r.kind === 'character' && r.id) {
            if (!nextUnlockedChars.includes(r.id)) {
              nextUnlockedChars.push(r.id);
              nextCharOffsets[r.id] = Math.max(0, Number(u.xp || 0));
              totalChars += 1;
            } else {
              nextCoins += 350;
              nextBerries += 180;
              totalCoins += 350;
              totalBerries += 180;
            }
          }
        }
      }

      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: {
            ...u,
            coins: nextCoins,
            secondaryCoins: nextBerries,
            inventory: nextInv,
            ownedPets: nextPets,
            petDuplicates: nextPetDup,
            ownedAccessories: nextAcc,
            accessoryDuplicates: nextAccDup,
            unlockedChars: nextUnlockedChars,
            charXpOffsets: nextCharOffsets,
            bodegaChests: nextChests,
            battlePass: {
              ...bp,
              claimedTiers: Array.from(nextClaimed).sort((a, b) => a - b),
              lastUpdatedAt: new Date().toISOString(),
            },
          },
        },
      };
    }, true);

    if (claimedCount > 0) {
      const parts: string[] = [];
      if (totalCoins > 0) parts.push(`+${totalCoins} 🪙`);
      if (totalBerries > 0) parts.push(`+${totalBerries} ${SECONDARY_CURRENCY_ICON}`);
      if (totalChars > 0) parts.push(`${totalChars} guerrero${totalChars > 1 ? 's' : ''}`);
      if (totalPets > 0) parts.push(`${totalPets} mascota${totalPets > 1 ? 's' : ''}`);
      if (totalAcc > 0) parts.push(`${totalAcc} accesorio${totalAcc > 1 ? 's' : ''}`);
      if (totalChests > 0) parts.push(`${totalChests} cofre${totalChests > 1 ? 's' : ''}`);
      if (totalItems > 0) parts.push(`${totalItems} ítem${totalItems > 1 ? 's' : ''}`);
      playShopCoinSound('buy');
      pushAchievementToast(
        `Pase de Batalla · ${claimedCount} niveles`,
        parts.join(' · ') || 'Todas las recompensas añadidas',
        'Todo reclamado'
      );
    }
  }, [currentUser, pushAchievementToast, updateDb]);

  const handleSellInventoryItem = useCallback(
    (itemId: string) => {
      if (!currentUser) return;
      const res = sellInventoryItemTransaction(currentUser, itemId);
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No se pudo vender este objeto.');
        return;
      }
      playShopCoinSound('sell');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const freshRes = sellInventoryItemTransaction(u, itemId);
        if (!freshRes.ok || !freshRes.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: freshRes.user,
          },
        };
      }, true);
      const itemName = getShopItemById(itemId)?.name || 'Objeto';
      pushToast(
        `💰 Vendiste "${itemName}" (+${res.deltaCoins} monedas · 70%). Saldo: ${res.balanceBefore} → ${res.balanceAfter}.`
      );
    },
    [currentUser, pushToast, updateDb]
  );

  const handleUseXpCapsule = useCallback(
    (itemId: string) => {
      if (!currentUser) return;
      const prevLevel = getLevelInfo(currentUser.xp).level;
      const prevStage = getActiveCharacterStage(currentUser);
      const res = consumeInventoryItemTransaction(currentUser, itemId);
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No tienes unidades disponibles.');
        return;
      }
      playConsumeItemSound('energy');
      const newLevel = getLevelInfo(res.user.xp).level;
      const newStage = getActiveCharacterStage(res.user);
      const evolved = newStage.stageName !== prevStage.stageName;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const freshRes = consumeInventoryItemTransaction(u, itemId);
        if (!freshRes.ok || !freshRes.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: freshRes.user,
          },
        };
      }, true);

      if (newLevel > prevLevel || evolved) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          newLevel,
          prevStage.stageIndex,
          newStage.stageIndex
        );
        triggerLevelUpCelebration(
          newLevel,
          evolved,
          newStage.stageName,
          newStage.char.auraColor,
          currentUser.charId,
          prevStage.stageName,
          delta.hpGain,
          delta.atkGain
        );
      }
      const itemName = getShopItemById(itemId)?.name || 'Cápsula XP';
      pushToast(`✨ ${itemName} usada: +${res.xpAdded || 0} XP ganados.`);
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const handleConsumeCombatItem = useCallback(
    (itemId: string): boolean => {
      if (!currentUser) return false;
      const latestUser = latestDbRef.current.users[currentUser.username];
      if (!latestUser) return false;
      const checkRes = consumeInventoryItemTransaction(latestUser, itemId);
      if (!checkRes.ok || !checkRes.user) return false;

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const freshRes = consumeInventoryItemTransaction(u, itemId);
        if (!freshRes.ok || !freshRes.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: freshRes.user,
          },
        };
      }, true);
      return true;
    },
    [currentUser, updateDb]
  );

  const handleEquipCosmetic = useCallback(
    (slot: keyof EquippedCosmetics, itemId: string | undefined) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextUser = itemId
          ? equipCosmeticTransaction(u, itemId)
          : {
              ...u,
              equippedCosmetics: {
                ...(u.equippedCosmetics || {}),
                [slot]: null,
              },
            };
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);
      if (itemId) {
        const itemName = getShopItemById(itemId)?.name || 'Estético';
        pushToast(`✨ Estético actualizado: "${itemName}".`);
      } else {
        pushToast('Estético desequipado.');
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleEquipStreakCosmetic = useCallback(
    (
      slot: 'frameId' | 'streakAuraId' | 'streakTitleId' | 'streakImpactId',
      rewardId: string | null
    ) => {
      if (!currentUser) return;
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      if (rewardId) {
        const def = getStreakRewardById(rewardId);
        if (!def || !isStreakRewardUnlocked(def, latestUser)) {
          pushToast('Todavía no desbloqueaste esta recompensa de constancia.');
          return;
        }
      }
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              equippedCosmetics: {
                ...(u.equippedCosmetics || {}),
                [slot]: rewardId,
              },
            },
          },
        };
      }, true);
      if (rewardId) {
        const def = getStreakRewardById(rewardId);
        pushToast(`🏅 Equipado: ${def?.icon || ''} ${def?.name || 'Recompensa'}.`);
      } else {
        pushToast('Recompensa de constancia desequipada.');
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleBuyAccessory = useCallback(
    (accessoryId: string, opts?: { fromCatalog?: boolean }) => {
      if (!currentUser) return;
      const dateKey = toShopLocalDateKey(new Date());
      const res = buyAccessoryShopItemTransaction(
        currentUser,
        accessoryId,
        dateKey,
        opts
      );
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No se pudo comprar este accesorio.');
        return;
      }
      playShopCoinSound('buy');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const fresh = buyAccessoryShopItemTransaction(
          u,
          accessoryId,
          dateKey,
          opts
        );
        if (!fresh.ok || !fresh.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: fresh.user,
          },
        };
      }, true);
      const def = getAccessoryById(accessoryId);
      if (res.isDuplicate) {
        pushToast(
          `★ Duplicado reforzado: "${def?.name || 'Pieza'}" subió a Maestría Nv.${res.newMasteryLevel || 1}.`
        );
      } else {
        pushToast(
          `${SECONDARY_CURRENCY_ICON} Compraste "${def?.name || 'Accesorio'}". Saldo: ${res.balanceBefore} → ${res.balanceAfter} ${SECONDARY_CURRENCY_NAME}.`
        );
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleOpenAccessorySupplyBox = useCallback((): AccessoryTransactionResult | null => {
    if (!currentUser) return null;
    const res = buyAccessorySupplyBoxTransaction(currentUser);
    if (!res.ok || !res.user) {
      pushToast(res.error || 'No se pudo invocar una pieza anime.');
      return res;
    }
    playShopCoinSound('buy');
    const updatedUser = res.user;
    updateDb((prev) => {
      const u = prev.users[currentUser.username];
      if (!u) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [currentUser.username]: updatedUser,
        },
      };
    }, true);
    if (res.isDuplicate && res.rolledItem) {
      pushToast(
        `♻️ Duplicado "${res.rolledItem.name}" → ${SECONDARY_CURRENCY_ICON} +${res.duplicateBonusBerries} ${SECONDARY_CURRENCY_NAME} · ★ Maestría Nv.${res.newMasteryLevel}`
      );
    } else if (res.rolledItem) {
      pushToast(
        `${res.rolledItem.icon} ¡Nueva pieza: "${res.rolledItem.name}" (${res.rolledItem.rarity})!`
      );
    }
    return res;
  }, [currentUser, pushToast, updateDb]);

  const handleEquipAccessory = useCallback(
    (
      accessoryId: string | null,
      slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
    ) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextUser = equipAccessoryTransaction(u, accessoryId, slotOverride);
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);
      if (accessoryId) {
        const def = getAccessoryById(accessoryId);
        pushToast(`🛡️ Accesorio actualizado: "${def?.name || 'Accesorio'}".`);
      } else {
        pushToast('Accesorio desequipado.');
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleEquipBestAccessories = useCallback(
    (targetSlot?: AccessorySlot) => {
      if (!currentUser) return;
      const res = equipBestAccessoriesTransaction(currentUser, targetSlot);
      if (res.changed) {
        updateDb((prev) => {
          const u = prev.users[currentUser.username];
          if (!u) return prev;
          const fresh = equipBestAccessoriesTransaction(u, targetSlot);
          return {
            ...prev,
            users: {
              ...prev.users,
              [currentUser.username]: fresh.user,
            },
          };
        }, true);
      }
      pushToast(res.summaryText);
    },
    [currentUser, pushToast, updateDb]
  );

  const handleBuyPet = useCallback(
    (petId: string, currency: 'coins' | 'secondary') => {
      if (!currentUser) return;
      const res = buyPetTransaction(currentUser, petId, currency);
      if (!res.ok || !res.user) {
        pushToast(res.error || 'No se pudo desbloquear esta mascota.');
        return;
      }
      playShopCoinSound('buy');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const fresh = buyPetTransaction(u, petId, currency);
        if (!fresh.ok || !fresh.user) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: fresh.user,
          },
        };
      }, true);
      const pet = getMiniPetById(petId);
      const icon = currency === 'coins' ? '🪙' : SECONDARY_CURRENCY_ICON;
      pushToast(
        `${icon} ¡${pet?.name || 'Mascota'} (${pet?.franchise || 'Anime'}) desbloqueada y equipada!`
      );
    },
    [currentUser, pushToast, updateDb]
  );

  const handleEquipPet = useCallback(
    (petId: string | null) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextUser = equipPetTransaction(u, petId);
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);
      const pet = petId ? getMiniPetById(petId) : undefined;
      if (pet && currentUser.equippedPetId !== pet.id) {
        pushToast(`🐾 Mascota equipada: ${pet.name} (${pet.franchise}).`);
      } else {
        pushToast('Mascota guardada.');
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleToggleFavoritePet = useCallback(
    (petId: string) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const nextUser = toggleFavoritePetTransaction(u, petId);
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUser,
          },
        };
      }, true);
    },
    [currentUser, updateDb]
  );

  const handleOpenPetPack = useCallback(
    (packId: PetPackId): PetPackOpenResult | null => {
      if (!currentUser) return null;
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      const res = openPetPackTransaction(latestUser, packId);
      if (!res.ok || !res.user || !res.pet) {
        pushToast(res.error || 'No se pudo abrir este sobre.');
        return { ok: false, error: res.error };
      }
      const nextUserSnapshot = res.user;
      playShopCoinSound('buy');
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: nextUserSnapshot,
          },
        };
      }, true);

      if (res.isDuplicate) {
        const refundPart =
          (res.refundSecondary || 0) > 0
            ? `+${res.refundSecondary} ${SECONDARY_CURRENCY_ICON}`
            : `+${res.refundCoins || 0} 🪙`;
        pushToast(
          res.maxedOut
            ? `♻️ ${res.pet.name} (Nv.5 Máx): +${res.shardsEarned || 0} ✨ y ${refundPart}.`
            : `♻️ ${res.pet.name} subió a Nv.${res.masteryLevel || 2} (+${res.shardsEarned || 0} ✨ y ${refundPart}).`
        );
      } else {
        pushToast(
          `✨ ¡Nueva mascota de sobre: ${res.pet.name} (${res.pet.franchise} · ${res.pet.rarity})!`
        );
      }
      return {
        ok: true,
        pet: res.pet,
        isDuplicate: res.isDuplicate,
        refundCoins: res.refundCoins,
        refundSecondary: res.refundSecondary,
        shardsEarned: res.shardsEarned,
        masteryLevel: res.masteryLevel,
        maxedOut: res.maxedOut,
      };
    },
    [currentUser, pushToast, updateDb]
  );

  const openShopAt = useCallback((section: ShopSubTab = 'sobres') => {
    setShopSubTab(section);
    setMainTab('tienda');
  }, []);

  const handleExchangeCurrency = useCallback(
    (direction: 'coins_to_berries' | 'berries_to_coins', packs: 1 | 5) => {
      if (!currentUser) return;
      const latest = latestDbRef.current.users[currentUser.username] || currentUser;
      const mult = packs === 5 ? 5 : 1;
      const curCoins = Math.max(0, Math.floor(Number(latest.coins || 0)));
      const curBerries = Math.max(0, Math.floor(Number(latest.secondaryCoins || 0)));

      if (direction === 'coins_to_berries') {
        const costCoins = 100 * mult;
        const gainBerries = 75 * mult;
        if (curCoins < costCoins) {
          pushToast(`Necesitas ${costCoins} monedas para este canje.`);
          return;
        }
        playShopCoinSound('buy');
        updateDb((prev) => {
          const u = prev.users[currentUser.username];
          if (!u) return prev;
          const uCoins = Math.max(0, Math.floor(Number(u.coins || 0)));
          if (uCoins < costCoins) return prev;
          return {
            ...prev,
            users: {
              ...prev.users,
              [currentUser.username]: {
                ...u,
                coins: uCoins - costCoins,
                secondaryCoins: Math.max(0, Math.floor(Number(u.secondaryCoins || 0))) + gainBerries,
              },
            },
          };
        }, true);
        pushToast(
          `🔄 Canje completado: -${costCoins} 🪙 → +${gainBerries} ${SECONDARY_CURRENCY_ICON} ${SECONDARY_CURRENCY_NAME}.`
        );
      } else {
        const costBerries = 100 * mult;
        const gainCoins = 115 * mult;
        if (curBerries < costBerries) {
          pushToast(`Necesitas ${costBerries} ${SECONDARY_CURRENCY_NAME} para este canje.`);
          return;
        }
        playShopCoinSound('buy');
        updateDb((prev) => {
          const u = prev.users[currentUser.username];
          if (!u) return prev;
          const uBerries = Math.max(0, Math.floor(Number(u.secondaryCoins || 0)));
          if (uBerries < costBerries) return prev;
          return {
            ...prev,
            users: {
              ...prev.users,
              [currentUser.username]: {
                ...u,
                secondaryCoins: uBerries - costBerries,
                coins: Math.max(0, Math.floor(Number(u.coins || 0))) + gainCoins,
              },
            },
          };
        }, true);
        pushToast(
          `🔄 Canje completado: -${costBerries} ${SECONDARY_CURRENCY_ICON} → +${gainCoins} 🪙 monedas.`
        );
      }
    },
    [currentUser, pushToast, updateDb]
  );

  const handleSwitchCharacter = useCallback(
    (charId: string) => {
      if (!currentUser) return;
      const unlocked = getUnlockedCharacterIds(currentUser);
      if (!unlocked.includes(charId)) {
        pushToast('Primero desbloquea este guerrero en la Tienda.');
        return;
      }
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              charId,
            },
          },
        };
      }, true);
      const nextStage = getActiveCharacterStage({ ...currentUser, charId });
      pushToast(
        `🥷 Guerrero activo: ${nextStage.char.name} (${nextStage.stageName}).`
      );
    },
    [currentUser, pushToast, updateDb]
  );

  const handleOpenBodegaChest = useCallback(
    (chestUid: string): OpenBodegaChestResult | { ok: false; error: string } => {
      if (!currentUser) {
        return { ok: false, error: 'Inicia sesión para abrir cofres.' };
      }
      const latestUser =
        latestDbRef.current.users[currentUser.username] || currentUser;
      const prevLevel = getLevelInfo(latestUser.xp).level;
      const prevStage = getActiveCharacterStage(latestUser);
      const openedChestMeta = (latestUser.bodegaChests || []).find(
        (c) => c.uid === chestUid
      );
      const res = openBodegaChestTransaction(latestUser, chestUid);
      if (!res.ok) {
        pushToast(res.error);
        return res;
      }

      const chestRarity = openedChestMeta?.rarity;
      if (
        res.unlockedWarriorId ||
        chestRarity === 'mítico' ||
        chestRarity === 'legendario' ||
        chestRarity === 'épico'
      ) {
        triggerSparkBurst({
          variant:
            chestRarity === 'mítico'
              ? 'mythic'
              : chestRarity === 'legendario' || res.unlockedWarriorId
              ? 'legendary'
              : 'epic',
          accentColor:
            chestRarity === 'mítico'
              ? '#F472B6'
              : chestRarity === 'legendario' || res.unlockedWarriorId
              ? '#FACC15'
              : '#A855F7',
        });
      }

      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        const hasChest = (u.bodegaChests || []).some((c) => c.uid === chestUid);
        if (!hasChest) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: res.nextUser,
          },
        };
      }, true);

      const newLevel = getLevelInfo(res.nextUser.xp).level;
      const newStage = getActiveCharacterStage(res.nextUser);
      const evolved = newStage.stageName !== prevStage.stageName;
      if (newLevel > prevLevel || evolved) {
        const delta = getLevelStatGainDelta(
          prevLevel,
          newLevel,
          prevStage.stageIndex,
          newStage.stageIndex
        );
        triggerLevelUpCelebration(
          newLevel,
          evolved,
          newStage.stageName,
          newStage.char.auraColor,
          res.nextUser.charId,
          prevStage.stageName,
          delta.hpGain,
          delta.atkGain
        );
      }

      return res;
    },
    [currentUser, pushToast, triggerLevelUpCelebration, updateDb]
  );

  const handleUpdateWellness = useCallback(
    (nextWellness: DailyWellnessState, bonusXp = 0, toastMsg?: string) => {
      if (!currentUser) return;
      updateDb((prev) => {
        const u = prev.users[currentUser.username];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [currentUser.username]: {
              ...u,
              xp: (u.xp || 0) + Math.max(0, bonusXp),
              wellness: nextWellness,
            },
          },
        };
      }, true);
      if (toastMsg) pushToast(toastMsg);
    },
    [currentUser, pushToast, updateDb]
  );

  const stepGoalToastDateRef = useRef<string | null>(null);

  const handleDetectedSteps = useCallback(
    (deltaSteps: number) => {
      if (!currentUser || deltaSteps <= 0) return;
      const username = currentUser.username;
      updateDb((prev) => {
        const u = prev.users[username];
        if (!u) return prev;
        const result = applyDetectedStepsToWellness(u, deltaSteps);
        const todayKey = getLocalDateKey();
        if (result.toastMsg && stepGoalToastDateRef.current !== todayKey) {
          stepGoalToastDateRef.current = todayKey;
          const msg = result.toastMsg;
          window.setTimeout(() => pushToast(msg), 0);
        }
        return {
          ...prev,
          users: {
            ...prev.users,
            [username]: {
              ...u,
              xp: (u.xp || 0) + result.bonusXp,
              wellness: result.nextWellness,
            },
          },
        };
      }, false);
    },
    [currentUser, pushToast, updateDb]
  );

  const {
    pedometerStatus,
    hasMotionEvents,
    keepAliveEnabled,
    wakeLockActive,
    wakeLockSupported,
    toggleKeepAlive,
    requestPedometerPermission,
  } = useAutoPedometer({
    enabled: Boolean(currentUser && currentUser.profileSetup),
    onStepsDetected: handleDetectedSteps,
    onNotify: pushToast,
  });

  const inactivityReminder = useInactivityNotifications({
    user: currentUser && currentUser.profileSetup ? currentUser : null,
    activeWorkout,
    onNotify: pushToast,
  });

  const [backupReminderTick, setBackupReminderTick] = useState(0);
  const [visualPrefs, setVisualPrefs] = useState(() => loadVisualPreferences());
  useEffect(() => {
    applyVisualPreferencesToDocument(visualPrefs);
    return subscribeVisualPreferences((next) => {
      setVisualPrefs(next);
      applyVisualPreferencesToDocument(next);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const backupReminder =
    currentUser && currentUser.profileSetup
      ? shouldShowBackupReminder(currentUser)
      : { show: false, daysSince: null };
  void backupReminderTick;

  const handleQuickJsonBackup = useCallback(() => {
    if (!currentUser) return;
    try {
      const jsonStr = buildUserBackupJson(currentUser, activeWorkout || null);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `animefit-backup-${currentUser.username.toLowerCase()}-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      saveLastBackupAt(currentUser.username);
      setBackupReminderTick((t) => t + 1);
      pushToast('Backup JSON descargado correctamente.');
    } catch {
      pushToast('No se pudo generar el backup JSON.');
    }
  }, [currentUser, activeWorkout, pushToast]);

  const handleStartStoryMissionWorkout = useCallback(
    (chapter: StoryChapter, routineId?: string) => {
      if (!currentUser) return;
      const existingActive = db.activeWorkouts[currentUser.username];
      if (existingActive) {
        setMainTab('entrenar');
        pushToast(
          existingActive.pausedForLater
            ? 'Tienes una sesión pausada en Entrenar: retómala o descártala antes de iniciar una misión.'
            : 'Ya tienes un entrenamiento activo en curso.'
        );
        return;
      }

      const validRoutines = (currentUser.routines || []).filter(
        (r) => r.exercises.length > 0
      );
      const preferredId =
        routineId || currentUser.storyRoutineId || validRoutines[0]?.id;
      const userRoutine =
        validRoutines.find((r) => r.id === preferredId) ||
        validRoutines[0] ||
        null;

      const sourceExercises = userRoutine
        ? userRoutine.exercises.filter((re) =>
            Boolean(getExerciseById(re.exId, currentUser))
          )
        : [];
      const finalItems =
        sourceExercises.length > 0
          ? sourceExercises
          : chapter.missionExercises;

      const exercises = finalItems.map((re) => {
        const sets =
          re.plannedSets && re.plannedSets.length > 0
            ? re.plannedSets.map((ps) => ({
                weight: ps.weight,
                reps: ps.reps,
                done: false,
                isPR: false,
              }))
            : Array.from({ length: Math.max(1, re.sets || 1) }, () => ({
                weight: '' as const,
                reps: re.targetReps
                  ? parseInt(re.targetReps, 10) || ('' as const)
                  : ('' as const),
                done: false,
                isPR: false,
              }));
        const def = getExerciseById(re.exId, currentUser);
        const baseline = getGlobalExerciseBaseline(currentUser, re.exId, {
          exName: def?.name,
          isCardio: def?.isCardio,
          isBodyweight: def?.isBodyweight,
        });
        return {
          exId: re.exId,
          exName: def?.name,
          targetReps: re.targetReps,
          supersetGroup:
            'supersetGroup' in re ? re.supersetGroup : undefined,
          notes: re.notes || currentUser.exerciseNotes?.[re.exId] || undefined,
          baselinePr: baseline.bestPr,
          baselineHasPrior: baseline.hasPriorRecord,
          sets,
        };
      });

      const workoutName =
        userRoutine && sourceExercises.length > 0
          ? `Cap. ${chapter.number}: ${userRoutine.name}`
          : chapter.missionName;

      const workout: ActiveWorkout = {
        name: workoutName,
        startedAt: Date.now(),
        restEndAt: null,
        restDuration: 90,
        exercises,
      };
      updateDb(
        (prev) => ({
          ...prev,
          activeWorkouts: {
            ...prev.activeWorkouts,
            [currentUser.username]: workout,
          },
        }),
        true
      );
      setMainTab('entrenar');
      pushToast(
        userRoutine && sourceExercises.length > 0
          ? `🏋️ Misión Cap. ${chapter.number} iniciada con tu rutina "${userRoutine.name}"!`
          : `🏋️ Misión "${chapter.missionName}" iniciada!`
      );
    },
    [currentUser, db.activeWorkouts, pushToast, updateDb]
  );

  const toastLayer = (
    <div
      aria-live="polite"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-[70] flex flex-col gap-2 pointer-events-none w-[92%] max-w-md"
    >
      {toasts.map((t) =>
        t.variant === 'achievement' ? (
          <div
            key={t.id}
            role="status"
            className="af-toast-pop af-toast-achievement af-shonen-shimmer bg-gradient-to-br from-[#131722] via-[#0A0B0F] to-[#1A1506] border-2 border-[#FACC15] text-[#F1F5F9] px-4 py-3 rounded-2xl text-left"
          >
            <div className="text-[11px] font-black uppercase tracking-wider text-[#FACC15]">
              {t.title || '🏅 ¡Logro Desbloqueado!'}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#F1F5F9] mt-0.5 tabular-nums">
              {t.text}
            </div>
            {t.subtitle && (
              <div className="text-[11px] font-semibold text-[#FACC15] mt-0.5 tabular-nums">
                {t.subtitle}
              </div>
            )}
          </div>
        ) : (
          <div
            key={t.id}
            className="af-toast-pop bg-[#0A0B0F] border border-[#FACC15] text-[#F1F5F9] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center shadow-2xl"
          >
            {t.text}
          </div>
        )
      )}
    </div>
  );

  if (!currentUser) {
    return (
      <>
        {toastLayer}
        <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />
      </>
    );
  }

  if (!currentUser.profileSetup || editingProfileOpen) {
    return (
      <>
        {toastLayer}
        <OnboardingScreen
          username={currentUser.username}
          initialSetup={currentUser.profileSetup}
          isEditing={Boolean(currentUser.profileSetup)}
          onCancel={
            currentUser.profileSetup
              ? () => setEditingProfileOpen(false)
              : undefined
          }
          onSubmit={handleSaveProfileSetup}
        />
      </>
    );
  }

  const lv = getLevelInfo(currentUser.xp);
  const st = getActiveCharacterStage(currentUser);
  const userCoins = Math.max(0, Math.floor(Number(currentUser.coins || 0)));
  const activeTheme = resolveActiveThemeAccent(currentUser, visualPrefs.themeMode, {
    customAccentHex: visualPrefs.customAccentHex,
    glowIntensity: visualPrefs.glowIntensity,
  });
  return (
    <div
      className="af-app-shell af-dynamic-shell"
      data-af-scheme={visualPrefs.colorScheme}
      data-af-theme={visualPrefs.themeMode}
      data-af-surface={visualPrefs.surfaceTone}
      data-af-glow={visualPrefs.glowIntensity}
      style={
        {
          '--af-dynamic-accent': activeTheme.accentHex,
          '--af-dynamic-secondary': activeTheme.secondaryHex,
          '--af-dynamic-glow-soft': activeTheme.glowSoft,
          '--af-dynamic-glow-secondary-soft': activeTheme.glowSecondarySoft,
          '--af-dynamic-glow-strong': activeTheme.glowStrong,
        } as React.CSSProperties
      }
    >
      <AmbientParticles
        enabled={visualPrefs.ambientParticles}
        activeTab={mainTab}
        accentHex={activeTheme.accentHex}
        secondaryHex={activeTheme.secondaryHex}
        density={visualPrefs.particleDensity}
        styleMode={visualPrefs.particleStyle}
        themeMode={visualPrefs.themeMode}
        reducedMotion={visualPrefs.reducedMotion}
      />
      {toastLayer}
      <LevelUpCelebration event={levelUpEvent} />
      <SparkBurstOverlay event={sparkBurstEvent} />

      {/* Top Navigation Bar (unmounted during fullscreen 3D PvP duel) */}
      {!hideAppChromeForDuel && (
      <header className="af-header-chrome">
        <div className="max-w-5xl mx-auto af-header-inner flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
          <div className="text-[12px] min-[400px]:text-[13.5px] sm:text-lg font-black italic tracking-tight whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] flex items-center gap-0.5 sm:gap-1">
            <span className="af-brand-bolt text-[#E62129] not-italic">⚡</span>
            <span className="text-[#F8FAFC] af-primary-text">ANIME</span>
            <span className="text-[#E62129] pr-0.5">FIT</span>
          </div>

          <nav className="hidden md:flex items-center gap-3 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setMainTab('entrenar')}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] ${
                mainTab === 'entrenar'
                  ? 'text-white bg-[#E62129]/16 border-[#F97316]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              Entrenar
            </button>
            <button
              type="button"
              onClick={() => setMainTab('historia')}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] ${
                mainTab === 'historia'
                  ? 'text-white bg-[#E62129]/16 border-[#F97316]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              Historia · Torre · Salas
            </button>
            <button
              type="button"
              onClick={() => setMainTab('pvp')}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] relative inline-flex items-center gap-1.5 ${
                mainTab === 'pvp' || mainTab === 'ranking'
                  ? 'text-white bg-[#E62129]/16 border-[#F97316]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              <span>PvP</span>
              {pvp.incomingInvites.length > 0 && (
                <span className="af-badge-pulse w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
              )}
              {(currentUser.friendNotifications || []).some((n) => !n.read) && (
                <span className="af-badge-pulse px-1.5 py-0.2 rounded bg-[#E62129] text-white text-[10px] font-black tabular-nums leading-tight">
                  {
                    (currentUser.friendNotifications || []).filter((n) => !n.read)
                      .length
                  }
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => openShopAt(shopSubTab)}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] inline-flex items-center gap-1 ${
                mainTab === 'tienda'
                  ? 'text-white bg-[#E62129]/16 border-[#FACC15]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Tienda</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('bodega')}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] inline-flex items-center gap-1.5 ${
                mainTab === 'bodega'
                  ? 'text-[#FACC15] bg-[#FACC15]/14 border-[#FACC15]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              <PackageOpen className="w-3.5 h-3.5" />
              <span>Bodega</span>
              {(currentUser.bodegaChests?.length || 0) > 0 && (
                <span className="af-badge-pulse px-1.5 py-0.2 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums leading-tight">
                  {currentUser.bodegaChests?.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMainTab('personaje')}
              className={`whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border transition-[color,background-color,border-color,transform] ${
                mainTab === 'personaje'
                  ? 'text-white bg-[#E62129]/16 border-[#F97316]/50'
                  : 'text-[#8A92A2] border-transparent hover:text-[#F1F5F9]'
              }`}
            >
              Guerrero
            </button>
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 justify-end">
            <button
              type="button"
              onClick={() => setMainTab('bodega')}
              aria-label="Abrir Bodega de Cofres"
              title="Abrir Bodega de Cofres"
              className="af-header-gold-pill min-h-[30px] sm:min-h-[36px] px-1.5 sm:px-2.5 rounded-xl inline-flex items-center gap-1 text-[10.5px] sm:text-xs font-black tabular-nums shrink-0"
            >
              <PackageOpen className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span className="hidden lg:inline text-[#FEF08A]">Bodega</span>
              <span className="text-[#FEF08A] text-[10.5px] sm:text-[11px] font-black leading-none">
                <AnimatedCounter value={currentUser.bodegaChests?.length || 0} durationMs={380} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('tienda')}
              title="Abrir Tienda e Inventario"
              className="af-header-gold-pill min-h-[30px] sm:min-h-[36px] px-1.5 sm:px-2.5 rounded-xl inline-flex items-center gap-1 text-[10.5px] sm:text-xs font-black tabular-nums shrink-0"
            >
              <Coins className="w-3.5 h-3.5 text-[#FACC15] shrink-0 drop-shadow-[0_0_6px_rgba(250,204,21,0.65)]" />
              <span className="text-[#FEF08A]">
                <AnimatedCounter value={userCoins} durationMs={520} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              aria-label="Tutorial de bienvenida"
              title="Guía de pestañas"
              className="af-icon-btn min-h-[30px] min-w-[26px] sm:min-h-[36px] sm:min-w-[36px] px-1 sm:px-2 rounded-full inline-flex items-center justify-center shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditingProfileOpen(true)}
              className="min-h-[32px] sm:min-h-[38px] pl-0.5 pr-1.5 sm:pr-2.5 rounded-full bg-[#141925] border border-white/10 hover:border-white/20 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap min-w-0 shrink overflow-hidden transition-colors"
              title={`Editar perfil de ${currentUser.username}`}
            >
              <span className="af-avatar-aura shrink-0 flex items-center justify-center">
                <CharacterAvatar
                  charId={st.char.id}
                  stageName={st.stageName}
                  level={st.effectiveLevel}
                  frameId={currentUser.equippedCosmetics?.frameId}
                  size="xs"
                />
              </span>
              <span className="flex flex-col items-start leading-none gap-0.5 min-w-0">
                <span className="flex items-baseline gap-1 min-w-0">
                  <span className="hidden min-[440px]:inline text-[11px] sm:text-xs font-extrabold text-[#F8FAFC] max-w-[74px] min-[500px]:max-w-[116px] sm:max-w-[180px] truncate">
                    {currentUser.username}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-black text-[#FACC15] tabular-nums shrink-0">
                    Nv.{lv.level}
                  </span>
                </span>
                <span className="flex items-center gap-1 sm:gap-1.5 w-full">
                  <span className="w-9 sm:w-14 h-1 rounded-full bg-[#07080D] border border-[#3B2E1E] overflow-hidden shrink-0">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-[#E62129] via-[#F97316] to-[#FACC15] shadow-[0_0_6px_rgba(250,204,21,0.7)]"
                      style={{ width: `${Math.max(4, lv.pct)}%` }}
                    />
                  </span>
                  <span className="hidden sm:inline text-[8.5px] font-black text-[#FDE68A] tabular-nums">
                    +XP
                  </span>
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmLogoutOpen(true)}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="af-icon-btn min-h-[30px] min-w-[26px] sm:min-h-[36px] sm:px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 hover:!text-[#FCA5A5] hover:!border-[#E62129]/60"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Salir</span>
            </button>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-[1px] w-full bg-white/[0.06]"
        />
      </header>
      )}

      <main className={hideAppChromeForDuel ? 'p-0 m-0 w-full max-w-none' : 'relative z-10 w-full max-w-5xl mx-auto af-safe-x sm:px-4 pt-3 pb-4 sm:py-4 overflow-x-clip'}>
        {(mainTab === 'entrenar' || mainTab === 'personaje') &&
          inactivityReminder.isInactive24h &&
          !inactivityReminder.inAppAlertDismissedToday &&
          !inactivitySessionDismissed &&
          (!activeWorkout || activeWorkout.pausedForLater) && (
            <div
              role="status"
              className="mb-3.5 rounded-xl border border-[#FACC15]/40 bg-[#0D1017] px-3 py-2 flex items-center justify-between gap-2.5 shadow-sm"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <div className="min-w-0 text-[11px] sm:text-xs leading-snug">
                  <span className="font-extrabold text-[#FACC15]">
                    {inactivityReminder.hoursSinceActivity ?? 24}h sin actividad
                  </span>
                  <span className="text-[#CBD5E1]">
                    {' '}
                    · Registra actividad hoy para cuidar tu racha.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {mainTab === 'personaje' && (
                  <button
                    type="button"
                    onClick={() => setMainTab('entrenar')}
                    className="af-crimson-btn min-h-[28px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap"
                  >
                    Entrenar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInactivitySessionDismissed(true)}
                  aria-label="Ocultar aviso durante esta sesión"
                  title="Ocultar durante esta sesión"
                  className="min-h-[28px] min-w-[28px] rounded-lg bg-[#101218] border border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9] inline-flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

        {(mainTab === 'entrenar' || mainTab === 'personaje') &&
          backupReminder.show &&
          (!activeWorkout || activeWorkout.pausedForLater) && (
            <div
              role="status"
              className="mb-3.5 rounded-xl border border-sky-400/35 bg-[#091019] px-3 py-2 flex items-center justify-between gap-2.5 shadow-sm"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Download className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <div className="min-w-0 text-[11px] sm:text-xs leading-snug">
                  <span className="font-extrabold text-sky-200">
                    Respaldo recomendado
                  </span>
                  <span className="text-[#CBD5E1]">
                    {' '}
                    ·{' '}
                    {backupReminder.daysSince === null
                      ? 'Aún no has guardado una copia JSON.'
                      : `Han pasado ${backupReminder.daysSince} días desde tu último backup.`}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleQuickJsonBackup}
                  className="min-h-[28px] px-2.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30 text-[11px] font-black whitespace-nowrap"
                >
                  Exportar JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentUser) snoozeBackupReminder(currentUser.username, 48);
                    setBackupReminderTick((t) => t + 1);
                  }}
                  aria-label="Recordar en 48 horas"
                  title="Recordar en 48 horas"
                  className="min-h-[28px] min-w-[28px] rounded-lg bg-[#101218] border border-[#1B1E26] text-[#8A92A2] hover:text-[#F1F5F9] inline-flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

        <OfflineNoticeBanner />

        <div key={mainTab} className="af-view-enter">
        {mainTab === 'entrenar' && (
          <TrainTab
            user={currentUser}
            activeWorkout={activeWorkout}
            onStartFreeWorkout={handleStartFreeWorkout}
            onStartRoutineWorkout={handleStartRoutineWorkout}
            onUpdateActiveWorkout={handleUpdateActiveWorkout}
            onRecordPR={handleRecordPR}
            onRecordOneRM={handleRecordOneRM}
            onCancelActiveWorkout={handleCancelActiveWorkout}
            onFinishActiveWorkout={handleFinishActiveWorkout}
            onSaveRoutine={handleSaveRoutine}
            onDeleteRoutine={handleDeleteRoutine}
            onTogglePublishRoutine={handleTogglePublishRoutine}
            onSetStoryRoutine={handleSetStoryRoutine}
            onAddGeneratedRoutines={handleAddGeneratedRoutines}
            onSaveFolder={handleSaveFolder}
            onDeleteFolder={handleDeleteFolder}
            onMoveRoutineToFolder={handleMoveRoutineToFolder}
            onSaveCustomExercise={handleSaveCustomExercise}
            onSaveExerciseNote={handleSaveExerciseNote}
            onUpdateWellness={handleUpdateWellness}
            pedometerStatus={pedometerStatus}
            hasMotionEvents={hasMotionEvents}
            keepAliveEnabled={keepAliveEnabled}
            wakeLockActive={wakeLockActive}
            wakeLockSupported={wakeLockSupported}
            onToggleKeepAlive={toggleKeepAlive}
            onRequestPedometerPermission={requestPedometerPermission}
            reminderSupported={inactivityReminder.supported}
            reminderPermission={inactivityReminder.permission}
            reminderEnabled={inactivityReminder.enabled}
            hoursSinceActivity={inactivityReminder.hoursSinceActivity}
            onRequestReminderPermission={inactivityReminder.requestNotificationPermission}
            onRefreshReminderPermission={inactivityReminder.refreshPermission}
            onToggleReminder={inactivityReminder.toggleNotifications}
            onTestReminder={inactivityReminder.sendTestNotification}
            onToast={pushToast}
            onNavigateToCharacter={() => setMainTab('personaje')}
            onOpenBodega={() => setMainTab('bodega')}
            onRestoreBackup={(payload: AnimeFitUserBackupPayload) => {
              updateDb((prev) => {
                const existing = prev.users[currentUser.username];
                if (!existing) return prev;
                const restoredProfile: UserProfile = {
                  ...payload.user,
                  username: existing.username,
                  pass: existing.pass ?? payload.user.pass,
                };
                const nextActiveWorkouts = { ...prev.activeWorkouts };
                if (payload.activeWorkout) {
                  nextActiveWorkouts[existing.username] = {
                    ...payload.activeWorkout,
                  };
                }
                return sanitizeDB({
                  ...prev,
                  users: {
                    ...prev.users,
                    [existing.username]: restoredProfile,
                  },
                  activeWorkouts: nextActiveWorkouts,
                });
              }, true);
              if (payload.bilbo) {
                saveBilboState(currentUser.username, payload.bilbo);
              }
              if (payload.dailyMissions) {
                saveDailyMissionsState(currentUser.username, payload.dailyMissions);
              }
              if (payload.visualPrefs) {
                saveVisualPreferences(payload.visualPrefs);
              }
              if (payload.equipmentLoadouts) {
                replaceEquipmentLoadouts(
                  currentUser.username,
                  payload.equipmentLoadouts
                );
              }
              if (payload.featuredBadgeId !== undefined) {
                saveFeaturedBadgeId(currentUser.username, payload.featuredBadgeId);
              }
              if (payload.oneRmGoals && typeof payload.oneRmGoals === 'object') {
                saveOneRmGoals(currentUser.username, payload.oneRmGoals);
              }
              if (payload.customExerciseGoals) {
                saveCustomExerciseGoals(
                  currentUser.username,
                  sanitizeCustomExerciseGoals(payload.customExerciseGoals)
                );
              }
              pushToast('✅ Respaldo JSON restaurado correctamente sin perder tu sesión.');
              return true;
            }}
          />
        )}

        {mainTab === 'historia' && (
          <StoryTab
            user={currentUser}
            onUpdateStory={handleUpdateStory}
            onCompleteChapter={handleCompleteStoryChapter}
            onStartMissionWorkout={handleStartStoryMissionWorkout}
            onSetStoryRoutine={handleSetStoryRoutine}
            onTowerFloorCleared={handleTowerAscentFloorCleared}
            onRoomCleared={handleRoomTowerCleared}
            onAwardRunChest={handleAwardTowerRunChest}
            onAcknowledgeNewContent={handleAcknowledgeNewContent}
            onBuyAccessory={handleBuyAccessory}
            onEquipAccessory={handleEquipAccessory}
            onEquipBestAccessories={handleEquipBestAccessories}
            onOpenAccessorySupplyBox={handleOpenAccessorySupplyBox}
            onBuyPet={handleBuyPet}
            onEquipPet={handleEquipPet}
            onToggleFavoritePet={handleToggleFavoritePet}
            onOpenPetPack={handleOpenPetPack}
            onConsumeItem={handleConsumeCombatItem}
            onOpenBodega={() => setMainTab('bodega')}
            onDiscoverRoomCodex={handleDiscoverRoomCodex}
            onAwardRunMissionReward={handleAwardRunMissionReward}
            onConsumeSalasWorkoutBoost={handleConsumeSalasWorkoutBoost}
            onSwitchCharacter={handleSwitchCharacter}
            onClaimBattlePassTier={handleClaimBattlePassTier}
            onClaimAllBattlePassTiers={handleClaimAllBattlePassTiers}
          />
        )}

        {(mainTab === 'pvp' || mainTab === 'ranking') && (
          <PvpTab
            currentUser={currentUser}
            allUsers={db.users}
            groups={db.groups}
            initialSubTab={mainTab === 'ranking' ? 'ranking' : 'combate'}
            connected={pvp.connected}
            reconnecting={pvp.reconnecting}
            onlineUsers={pvp.onlineUsers}
            incomingInvites={pvp.incomingInvites}
            roomCode={pvp.roomCode}
            queuedPublic={pvp.queuedPublic}
            queueSize={pvp.queueSize}
            lastEmote={pvp.lastEmote}
            activeMatch={pvp.activeMatch}
            onRetryConnect={pvp.retryConnect}
            onAddFriendByName={handleAddFriendByName}
            onToggleFriend={handleToggleFriend}
            onCloneRoutine={handleCloneRoutine}
            onToggleGroup={handleToggleGroup}
            onCreateGroup={handleCreateGroup}
            onMarkFriendNotificationsRead={handleMarkFriendNotificationsRead}
            onEquipAccessory={handleEquipAccessory}
            onEquipPet={handleEquipPet}
            onToggleFavoritePet={handleToggleFavoritePet}
            onOpenPetPack={handleOpenPetPack}
            onSendChallenge={pvp.sendChallenge}
            onAcceptInvite={pvp.acceptInvite}
            onDeclineInvite={pvp.declineInvite}
            onCreateRoom={pvp.createRoom}
            onLeaveRoom={pvp.leaveRoom}
            onJoinRoom={pvp.joinRoom}
            onJoinPublicQueue={pvp.joinPublicQueue}
            onLeavePublicQueue={pvp.leavePublicQueue}
            onSendEmote={pvp.sendEmote}
            onSendAction={pvp.sendAction}
            onSendRealtimeMode={pvp.sendRealtimeMode}
            onSendRealtimePose={pvp.sendRealtimePose}
            onSendRealtimeAction={pvp.sendRealtimeAction}
            onSendRealtimeHazard={pvp.sendRealtimeHazard}
            onSubscribeRivalPose={pvp.subscribeRivalPose}
            onSendClashTap={pvp.sendClashTap}
            onSendClashSync={pvp.sendClashSync}
            onForfeitMatch={pvp.forfeitMatch}
            onRequestRematch={pvp.requestRematch}
            onClearMatch={pvp.clearMatch}
            onToast={pushToast}
            onOpenShop={(section) => openShopAt(section || 'sobres')}
            kothState={pvp.kothState}
            kothLastRoundEnd={pvp.kothLastRoundEnd}
            kothUnsupported={pvp.kothUnsupported}
            onSyncKothRoom={pvp.syncKothRoom}
            onJoinKothRoom={pvp.joinKothRoom}
            onLeaveKothRoom={pvp.leaveKothRoom}
            onSetKothReady={pvp.setKothReady}
            onSendKothAction={pvp.sendKothAction}
            onForfeitKothRound={pvp.forfeitKothRound}
            duel3dState={pvp.duel3dState}
            duel3dQueued={pvp.duel3dQueued}
            duel3dQueueSize={pvp.duel3dQueueSize}
            duel3dRoomCode={pvp.duel3dRoomCode}
            onSubscribeDuel3dEvents={pvp.subscribeDuel3dEvents}
            onJoinDuel3dQueue={pvp.joinDuel3dQueue}
            onCreateDuel3dRoom={pvp.createDuel3dRoom}
            onJoinDuel3dRoom={pvp.joinDuel3dRoom}
            onLeaveDuel3d={pvp.leaveDuel3d}
            onSendDuel3dPose={pvp.sendDuel3dPose}
            onSendDuel3dAction={pvp.sendDuel3dAction}
            onReportDuel3dHit={pvp.reportDuel3dHit}
            onClaimDuel3dDrop={pvp.claimDuel3dDrop}
            onForfeitDuel3d={pvp.forfeitDuel3d}
            onRequestDuel3dRematch={pvp.requestDuel3dRematch}
          />
        )}

        {mainTab === 'tienda' && (
          <ShopTab
            user={currentUser}
            initialSubTab={shopSubTab}
            onSubTabChange={setShopSubTab}
            onBuyItem={handleBuyShopItem}
            onBuyCharacter={handleBuyShopCharacter}
            onSellItem={handleSellInventoryItem}
            onUseXpCapsule={handleUseXpCapsule}
            onEquipCosmetic={handleEquipCosmetic}
            onSwitchCharacter={handleSwitchCharacter}
            onBuyAccessory={handleBuyAccessory}
            onEquipAccessory={handleEquipAccessory}
            onEquipBestAccessories={handleEquipBestAccessories}
            onOpenAccessorySupplyBox={handleOpenAccessorySupplyBox}
            onOpenPetPack={handleOpenPetPack}
            onEquipPet={handleEquipPet}
            onToggleFavoritePet={handleToggleFavoritePet}
            onExchangeCurrency={handleExchangeCurrency}
            onAcknowledgeNewContent={handleAcknowledgeNewContent}
          />
        )}

        {mainTab === 'bodega' && (
          <BodegaTab
            user={currentUser}
            onOpenChest={handleOpenBodegaChest}
            onEquipWarrior={handleSwitchCharacter}
            onEquipAccessory={(accId) => handleEquipAccessory(accId)}
            onEquipPet={(petId) => handleEquipPet(petId)}
            onNavigateTab={(tab) => setMainTab(tab)}
          />
        )}

        {mainTab === 'personaje' && (
          <CharacterTab
            user={currentUser}
            activeWorkout={activeWorkout}
            onDeleteAccount={handleDeleteAccount}
            onChangePassword={handleChangePassword}
            onEditProfile={() => setEditingProfileOpen(true)}
            onOpenShop={(section) => openShopAt(section || 'sobres')}
            onOpenTrain={() => setMainTab('entrenar')}
            onEquipAccessory={handleEquipAccessory}
            onEquipBestAccessories={handleEquipBestAccessories}
            onEquipStreakCosmetic={handleEquipStreakCosmetic}
            onEquipPet={handleEquipPet}
            onToggleFavoritePet={handleToggleFavoritePet}
            onRestoreBackup={(payload: AnimeFitUserBackupPayload) => {
              updateDb((prev) => {
                const existing = prev.users[currentUser.username];
                if (!existing) return prev;
                const restoredProfile: UserProfile = {
                  ...payload.user,
                  username: existing.username,
                  pass: existing.pass ?? payload.user.pass,
                };
                const nextActiveWorkouts = { ...prev.activeWorkouts };
                if (payload.activeWorkout) {
                  nextActiveWorkouts[existing.username] = {
                    ...payload.activeWorkout,
                  };
                }
                return sanitizeDB({
                  ...prev,
                  users: {
                    ...prev.users,
                    [existing.username]: restoredProfile,
                  },
                  activeWorkouts: nextActiveWorkouts,
                });
              }, true);
              if (payload.bilbo) {
                saveBilboState(currentUser.username, payload.bilbo);
              }
              if (payload.dailyMissions) {
                saveDailyMissionsState(currentUser.username, payload.dailyMissions);
              }
              if (payload.visualPrefs) {
                saveVisualPreferences(payload.visualPrefs);
              }
              if (payload.equipmentLoadouts) {
                replaceEquipmentLoadouts(
                  currentUser.username,
                  payload.equipmentLoadouts
                );
              }
              if (payload.featuredBadgeId !== undefined) {
                saveFeaturedBadgeId(currentUser.username, payload.featuredBadgeId);
              }
              if (payload.oneRmGoals && typeof payload.oneRmGoals === 'object') {
                saveOneRmGoals(currentUser.username, payload.oneRmGoals);
              }
              if (payload.customExerciseGoals) {
                saveCustomExerciseGoals(
                  currentUser.username,
                  sanitizeCustomExerciseGoals(payload.customExerciseGoals)
                );
              }
              pushToast('✅ Respaldo JSON restaurado correctamente sin perder tu sesión.');
              return true;
            }}
          />
        )}
        </div>
      </main>

      {/* Mobile Bottom 5-Tab Navigation (unmounted during fullscreen 3D PvP duel) */}
      {!hideAppChromeForDuel && (
      <nav
        aria-label="Navegación principal"
        className="md:hidden af-bottom-nav"
      >
        <div className="af-bottom-nav-grid">
          <button
            type="button"
            data-active={mainTab === 'entrenar' ? 'true' : 'false'}
            onClick={() => setMainTab('entrenar')}
            className="af-nav-btn"
          >
            <Dumbbell
              className={`af-nav-icon ${
                mainTab === 'entrenar' ? 'text-[#FF4D54]' : ''
              }`}
            />
            <span>Entrenar</span>
          </button>
          <button
            type="button"
            data-active={mainTab === 'historia' ? 'true' : 'false'}
            onClick={() => setMainTab('historia')}
            className="af-nav-btn"
          >
            <BookOpen
              className={`af-nav-icon ${
                mainTab === 'historia' ? 'text-[#FF4D54]' : ''
              }`}
            />
            <span>Historia</span>
          </button>
          <button
            type="button"
            data-active={mainTab === 'pvp' || mainTab === 'ranking' ? 'true' : 'false'}
            onClick={() => setMainTab('pvp')}
            className="af-nav-btn"
          >
            <Swords
              className={`af-nav-icon ${
                mainTab === 'pvp' || mainTab === 'ranking' ? 'text-[#FF4D54]' : ''
              }`}
            />
            <span>PvP</span>
            {pvp.incomingInvites.length > 0 && (
              <span className="af-badge-pulse absolute top-2 right-4 w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
            )}
            {(currentUser.friendNotifications || []).some((n) => !n.read) && (
              <span className="af-badge-pulse absolute top-1.5 right-2 px-1 rounded bg-[#E62129] text-[9px] font-black text-white tabular-nums leading-tight">
                {(currentUser.friendNotifications || []).filter((n) => !n.read).length}
              </span>
            )}
          </button>
          <button
            type="button"
            data-active={mainTab === 'tienda' ? 'true' : 'false'}
            data-accent="gold"
            onClick={() => openShopAt(shopSubTab)}
            className="af-nav-btn"
          >
            <Store
              className={`af-nav-icon ${
                mainTab === 'tienda' ? 'text-[#FACC15]' : ''
              }`}
            />
            <span>Tienda</span>
          </button>
          <button
            type="button"
            data-active={mainTab === 'personaje' ? 'true' : 'false'}
            onClick={() => setMainTab('personaje')}
            className="af-nav-btn"
          >
            <Zap
              className={`af-nav-icon ${
                mainTab === 'personaje' ? 'text-[#FF4D54]' : ''
              }`}
            />
            <span>Guerrero</span>
          </button>
        </div>
      </nav>
      )}

      {/* Auto-assigned warrior welcome modal */}
      <Modal
        open={assignedCharId !== null}
        title="🎲 ¡Tu Guerrero ha sido Asignado!"
        onClose={() => setAssignedCharId(null)}
      >
        {assignedCharId && (() => {
          const assigned = getCharacterById(assignedCharId);
          return (
            <div className="flex flex-col gap-4 text-center">
              <div
                className="rounded-2xl border p-6 bg-[radial-gradient(circle_at_50%_20%,rgba(230,33,41,0.08),#07080B_75%)]"
                style={{ borderColor: `${assigned.auraColor}66` }}
              >
                <div
                  className="af-float-soft w-32 h-32 mx-auto rounded-full flex items-center justify-center border-[3px] bg-[#030406] aura-pulse"
                  style={{ borderColor: assigned.auraColor }}
                >
                  <CharacterAvatar
                    charId={assigned.id}
                    stageName={assigned.stages[0]?.phase}
                    level={1}
                    size="xl"
                    className="border-0"
                  />
                </div>
                <div className="text-xs font-semibold text-[#8A92A2] mt-3">
                  {assigned.anime}
                </div>
                <h3 className="text-2xl font-black text-[#F1F5F9] mt-0.5">
                  {assigned.name}
                </h3>
                <div
                  className="text-sm font-extrabold mt-1"
                  style={{ color: assigned.auraColor }}
                >
                  ⚡ Nivel 1 · {assigned.stages[0].phase}
                </div>
                <p className="text-xs text-[#8A92A2] mt-2">
                  Este guerrero fue asignado automáticamente a tu cuenta. Entrena para desbloquear sus {assigned.stages.length} fases evolutivas.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAssignedCharId(null);
                    setMainTab('personaje');
                  }}
                  className="af-energy-btn min-h-[44px] rounded-xl text-xs font-bold text-[#F1F5F9]"
                >
                  Ver Evoluciones
                </button>
                <button
                  type="button"
                  onClick={() => setAssignedCharId(null)}
                  className="af-crimson-btn min-h-[44px] rounded-xl text-white text-xs font-bold"
                >
                  ¡A Entrenar!
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
      {/* Welcome step-by-step tutorial modal for new users */}
      <WelcomeTutorialModal
        open={tutorialOpen}
        username={currentUser.username}
        onClose={closeWelcomeTutorial}
      />

      {/* Automatic Sunday Weekly Summary Modal */}
      <WeeklySundaySummaryModal
        open={sundaySummaryOpen}
        user={currentUser}
        onClose={closeSundaySummary}
      />

      {/* Logout confirmation modal */}
      <Modal
        open={confirmLogoutOpen}
        title="¿Cerrar sesión?"
        onClose={() => setConfirmLogoutOpen(false)}
      >
        <p className="text-sm text-[#8A92A2]">
          Tu cuenta <strong className="text-[#F1F5F9]">{currentUser.username}</strong>, tu guerrero y tu progreso quedan guardados. Si solo sales de la app sin cerrar sesión, volverás a entrar conectado automáticamente.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(false)}
            className="af-energy-btn min-h-[42px] px-4 rounded-xl text-xs font-bold text-[#F1F5F9]"
          >
            Seguir conectado
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[42px] px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
          >
            Cerrar sesión
          </button>
        </div>
      </Modal>
    </div>
  );
}
