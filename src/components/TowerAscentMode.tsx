import type {
  AccessorySlot,
  ChestRewardSummary,
  NewContentIndicators,
  UserProfile,
} from '../types/animefit';
import type { PetPackId } from '../data/petsCatalog';
import type { AccessoryTransactionResult } from '../utils/animefit';
import type { PetPackOpenResult } from './PetPackOpenerSection';
import {
  RoomTowerMode,
  type RunAwardedChestResult,
  type RunMissionRewardPayload,
  type TowerFloorClearResult,
} from './RoomTowerMode';

export type { TowerFloorClearResult };

interface TowerAscentModeProps {
  user: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFloorCleared: (
    clearedFloor: number,
    sagaId?: string,
    rewardMult?: number,
    clearedOnTime?: boolean
  ) => TowerFloorClearResult;
  onAwardRunChest?: (
    clearedFloors: number,
    sagaId: string,
    reason: 'end' | 'exit'
  ) => RunAwardedChestResult | ChestRewardSummary | null;
  onOpenBodega?: () => void;
  onAcknowledgeNewContent?: (kind: keyof NewContentIndicators) => void;
  onBuyAccessory: (accessoryId: string, opts?: { fromCatalog?: boolean }) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onOpenAccessorySupplyBox?: () => AccessoryTransactionResult | null | void;
  onBuyPet?: (petId: string, currency: 'coins' | 'secondary') => void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackId) => PetPackOpenResult | null | void;
  onDiscoverRoomCodex?: (upgradeIds: string[], synergyIds: string[]) => void;
  onAwardRunMissionReward?: (reward: RunMissionRewardPayload) => void;
  onConsumeSalasWorkoutBoost?: () => boolean;
}

export function TowerAscentMode({
  user,
  soundEnabled,
  onToggleSound,
  onFloorCleared,
  onAwardRunChest,
  onOpenBodega,
  onAcknowledgeNewContent,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  onBuyPet,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  onDiscoverRoomCodex,
  onAwardRunMissionReward,
  onConsumeSalasWorkoutBoost,
}: TowerAscentModeProps) {
  return (
    <RoomTowerMode
      mode="torre"
      user={user}
      soundEnabled={soundEnabled}
      onToggleSound={onToggleSound}
      onRoomCleared={onFloorCleared}
      onAwardRunChest={onAwardRunChest}
      onOpenBodega={onOpenBodega}
      onAcknowledgeNewContent={onAcknowledgeNewContent}
      onBuyAccessory={onBuyAccessory}
      onEquipAccessory={onEquipAccessory}
      onEquipBestAccessories={onEquipBestAccessories}
      onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
      onBuyPet={onBuyPet}
      onEquipPet={onEquipPet}
      onToggleFavoritePet={onToggleFavoritePet}
      onOpenPetPack={onOpenPetPack}
      onDiscoverRoomCodex={onDiscoverRoomCodex}
      onAwardRunMissionReward={onAwardRunMissionReward}
      onConsumeSalasWorkoutBoost={onConsumeSalasWorkoutBoost}
    />
  );
}
