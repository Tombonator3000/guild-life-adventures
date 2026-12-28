import { useEffect, useRef, useState } from 'react';

interface TurnTransitionPlayer {
  id: string;
  isAI: boolean;
  isGameOver: boolean;
}

interface UseGameBoardTurnTransitionOptions {
  players: readonly TurnTransitionPlayer[];
  currentPlayer: TurnTransitionPlayer | null | undefined;
  phase: string;
  isOnline: boolean;
}

export function useGameBoardTurnTransition({
  players,
  currentPlayer,
  phase,
  isOnline,
}: UseGameBoardTurnTransitionOptions) {
  const [showTurnTransition, setShowTurnTransition] = useState(false);
  const lastHumanPlayerId = useRef<string | null>(null);
  const activeHumanPlayers = players.filter(player => !player.isAI && !player.isGameOver);
  const isMultiHuman = !isOnline && activeHumanPlayers.length >= 2;

  const currentPlayerId = currentPlayer?.id;
  const currentPlayerIsAI = currentPlayer?.isAI;

  useEffect(() => {
    if (!currentPlayerId || !isMultiHuman || currentPlayerIsAI) return;

    if (
      lastHumanPlayerId.current
      && lastHumanPlayerId.current !== currentPlayerId
      && phase === 'playing'
    ) {
      setShowTurnTransition(true);
    }

    lastHumanPlayerId.current = currentPlayerId;
  }, [currentPlayerId, currentPlayerIsAI, isMultiHuman, phase]);

  return {
    showTurnTransition,
    dismissTurnTransition: () => setShowTurnTransition(false),
  };
}
