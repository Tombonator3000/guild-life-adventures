import { useShallow } from 'zustand/react/shallow';
import type { Player, LocationId } from '@/types/game.types';
import { useTranslation } from '@/i18n';
import { HOUSING_DATA } from '@/data/housing';
import { JonesButton } from './JonesStylePanel';
import { RoomScene, HomeActionBar } from './home';
import { getQuestLocationObjectives } from '@/data/quests';
import { useGameStore } from '@/store/gameStore';
import { playSFX } from '@/audio/sfxManager';
import { toast } from 'sonner';
import { Swords } from 'lucide-react';

interface HomePanelProps {
  player: Player;
  locationId: LocationId;
  onDone: () => void;
}

/** Check if the player actually rents at this housing location */
function playerRentsHere(housing: string, locationId: LocationId): boolean {
  if (locationId === 'noble-heights') return housing === 'noble';
  if (locationId === 'slums') return housing === 'slums';
  return false;
}

export function HomePanel({
  player,
  locationId,
  onDone,
}: HomePanelProps) {
  const { t } = useTranslation();
  const store = useGameStore(useShallow(state => ({
    completeLocationObjective: state.completeLocationObjective,
    performHomeActivity: state.performHomeActivity,
    swapOutfits: state.swapOutfits,
  })));

  // LOQ: Quest objective banner for home locations
  // Use nlChainProgress for nlchain quests, questChainProgress for linear chains
  const chainProgressForLOQ = player.activeQuest?.startsWith('nlchain:') ? player.nlChainProgress : player.questChainProgress;
  const questObjectives = getQuestLocationObjectives(player.activeQuest, chainProgressForLOQ);
  const questProgress = player.questLocationProgress ?? [];
  const pendingObjectiveHere = questObjectives.find(
    o => o.locationId === locationId && !questProgress.includes(o.id)
  );
  const handleCompleteObjective = () => {
    if (!pendingObjectiveHere) return;
    playSFX('quest-complete');
    store.completeLocationObjective(player.id, pendingObjectiveHere.id);
  };
  if (player.housing === 'homeless') {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#1a1410] p-4">
        <div className="text-[#8b7355] text-center font-mono">
          <p className="text-lg mb-2">{t('panelHome.homeless')}</p>
          <p className="text-sm">{t('panelHome.homelessMessage')}</p>
        </div>
        <JonesButton label={t('common.done')} onClick={onDone} className="mt-4" />
      </div>
    );
  }

  const rentsHere = playerRentsHere(player.housing, locationId);

  // Player doesn't rent here — show "For Rent" display
  if (!rentsHere) {
    const forRentImage = `${import.meta.env.BASE_URL}locations/for-rent.jpg`;
    const locationName = locationId === 'noble-heights' ? t('locations.nobleHeights') : t('locations.slums');
    return (
      <div className="h-full flex flex-col overflow-hidden select-none" style={{ background: '#1a1410' }}>
        <div
          className="flex-1 relative overflow-hidden flex items-center justify-center"
          style={{
            backgroundImage: `url(${forRentImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.3)' }} />
          <div className="relative z-10 text-center p-4">
            <h2
              className="font-display text-xl font-bold mb-2"
              style={{ color: '#f0e8d8', textShadow: '0 2px 6px rgba(0,0,0,0.8)' }}
            >
              {locationName}
            </h2>
            <p
              className="text-sm"
              style={{ color: '#d4c8a0', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}
            >
              {t('panelHome.visitLandlord')}
            </p>
          </div>
        </div>
        <div
          className="shrink-0 flex items-center justify-center py-2 px-3"
          style={{
            background: 'linear-gradient(180deg, #3d3224 0%, #2d2218 100%)',
            borderTop: '2px solid #8b7355',
          }}
        >
          <JonesButton label={t('common.done')} onClick={onDone} />
        </div>
      </div>
    );
  }

  const housingData = HOUSING_DATA[player.housing];
  const isNoble = player.housing === 'noble';
  const isSlums = player.housing === 'slums';
  // Player is at their own home location (not visiting the other home)
  const isHome = (isNoble && locationId === 'noble-heights') || (isSlums && locationId === 'slums');

  // Get owned appliances
  const ownedAppliances = Object.keys(player.appliances).filter(
    id => player.appliances[id] && !player.appliances[id].isBroken
  );
  const brokenAppliances = Object.keys(player.appliances).filter(
    id => player.appliances[id]?.isBroken
  );

  // Get owned durables
  const ownedDurables = Object.keys(player.durables).filter(
    id => player.durables[id] > 0
  );

  const canRelax = player.timeRemaining >= housingData.relaxationRate && housingData.relaxationRate > 0;
  const canSleep = player.timeRemaining >= 8;

  const runHomeActivity = (activity: 'relax' | 'sleep') => {
    const result = store.performHomeActivity(player.id, activity);
    if (!result) return;
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
  };

  const handleRelax = () => runHomeActivity('relax');
  const handleSleep = () => runHomeActivity('sleep');

  return (
    <div className="h-full flex flex-col overflow-hidden select-none" style={{ background: '#1a1410' }}>
      {/* LOQ: Quest objective banner at home location */}
      {pendingObjectiveHere && (
        <div className="flex-shrink-0 bg-amber-900/80 border border-amber-400/70 px-3 py-2 flex items-center gap-2 z-20">
          <Swords className="w-4 h-4 text-amber-300 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-amber-200 text-xs font-semibold leading-tight truncate">Quest Objective</p>
            <p className="text-amber-100/80 text-xs leading-tight truncate">{pendingObjectiveHere.description}</p>
          </div>
          <button
            onClick={handleCompleteObjective}
            className="flex-shrink-0 px-2 py-1 bg-amber-500 hover:bg-amber-400 text-amber-950 rounded text-xs font-bold transition-colors"
          >
            {pendingObjectiveHere.actionText}
          </button>
        </div>
      )}
      {/* Header banner */}
      <div
        className="home-panel-heading text-center py-1.5 font-bold tracking-widest uppercase text-white shrink-0 relative"
        style={{
          background: isNoble
            ? 'linear-gradient(180deg, #6b4e8a 0%, #4a3568 100%)'
            : isSlums
              ? 'linear-gradient(180deg, #5c4a32 0%, #3d3224 100%)'
              : 'linear-gradient(180deg, #5a4d3e 0%, #4a3d2e 100%)',
          borderBottom: `2px solid ${isNoble ? '#8a6aaa' : '#8b7355'}`,
          fontSize: 'clamp(0.7rem, 1.5vw, 1rem)',
        }}
      >
        {isNoble ? t('housing.noble.name') : t('housing.slums.name')}

      </div>

      <RoomScene
        isNoble={isNoble}
        ownedAppliances={ownedAppliances}
        brokenAppliances={brokenAppliances}
        ownedDurables={ownedDurables}
        relaxation={player.relaxation}
      />

      <HomeActionBar
        isNoble={isNoble}
        canRelax={canRelax}
        canSleep={canSleep}
        relaxHours={housingData.relaxationRate}
        onRelax={handleRelax}
        onSleep={handleSleep}
        onDone={onDone}
      />

      {/* A/B Outfit system — show when player has or can store a backup outfit */}
      {isHome && (
        <div
          className="shrink-0 px-3 py-1.5 flex items-center gap-2 flex-wrap"
          style={{
            background: isNoble ? 'rgba(74,53,104,0.72)' : 'rgba(45,34,24,0.78)',
            borderTop: `1px solid ${isNoble ? '#6a4a8a' : '#6a5640'}`,
            fontSize: 'clamp(0.68rem, 0.9vw, 0.78rem)',
          }}
        >
          <span style={{ color: isNoble ? '#d8bff2' : '#e5c690', fontWeight: 'bold' }}>
            Wardrobe:
          </span>
          <span style={{ color: isNoble ? '#f0e2fa' : '#f3e6cc' }}>
            Active: {player.clothingCondition}%
          </span>
          {player.backupOutfit !== null ? (
            <>
              <span style={{ color: isNoble ? '#e0c8f0' : '#d4c4a4' }}>
                Stored: {player.backupOutfit}%
              </span>
              <button
                onClick={() => {
                  const ok = store.swapOutfits(player.id);
                  if (ok) toast.success('Outfit swapped!');
                }}
                className="font-bold uppercase tracking-wider transition-colors"
                style={{
                  background: 'linear-gradient(180deg, #7a5a3a 0%, #6a4a2a 100%)',
                  color: '#f0e0c0',
                  border: '1px solid #9a7a5a',
                  borderRadius: '3px',
                  padding: 'clamp(2px, 0.3vw, 4px) clamp(6px, 1vw, 12px)',
                  fontSize: 'inherit',
                  cursor: 'pointer',
                }}
                title="Swap active outfit with stored backup"
              >
                Swap Outfits
              </button>
            </>
          ) : (
            <span style={{ color: isNoble ? '#d4c4e8' : '#d8c5a2', fontStyle: 'italic' }}>
              No backup — buy a second outfit at the Armory
            </span>
          )}
        </div>
      )}


    </div>
  );
}
