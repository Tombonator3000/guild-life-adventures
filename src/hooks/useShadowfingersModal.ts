import { useGameStore } from '@/store/gameStore';

// Hook to use Shadowfingers modal state
export function useShadowfingersModal() {
  const shadowfingersEvent = useGameStore((state) => state.shadowfingersEvent);
  const dismissShadowfingersEvent = useGameStore((state) => state.dismissShadowfingersEvent);

  return {
    event: shadowfingersEvent,
    dismiss: dismissShadowfingersEvent,
  };
}
