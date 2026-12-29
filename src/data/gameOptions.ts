/**
 * Game Options — centralized settings storage.
 * Persists to localStorage. Provides non-React access for game logic (helpers).
 */

const STORAGE_KEY = 'guild-life-options';

export type EnvironmentDetail = 'full' | 'reduced' | 'off';

export type BorderStyle = 'stone' | 'leather' | 'wood' | 'iron' | 'parchment' | 'none';
export type TextSize = 'small' | 'medium' | 'large' | 'x-large';

export interface GameOptions {
  // === Gameplay ===
  enableAging: boolean;        // Player aging system (birthdays, elder decay, health crises)
  enableWeatherEvents: boolean; // Random weather events affecting gameplay
  enableFestivals: boolean;    // Seasonal festivals every 12 weeks
  enablePermadeath: boolean;   // Players die permanently (vs respawn at cost)
  enableHexesCurses: boolean;  // Dark magic sabotage: hex locations, curse opponents, destroy equipment
  enableAdaptiveAI: boolean;   // Subtly adjust rival strength after week 5 to keep matches close

  // === Display ===
  environmentDetail: EnvironmentDetail; // Local visual preference; never changes weather rules
  cloudShadowIntensity: number; // 0 – 1.3 bounded multiplier on cloud shadow darkening
  showEventAnimations: boolean; // Animate event popups
  compactUI: boolean;          // Use compact stat displays
  showTurnNotifications: boolean; // Show turn-change notifications
  borderStyle: BorderStyle;    // Side panel border style: stone, leather, or none
  textSize: TextSize;          // Global text size scaling

  // === Game Speed ===
  autoEndTurn: boolean;        // Auto-end turn when time runs out

  // === Opponent Visibility ===
  showOpponentActions: boolean; // Show what AI/opponent is doing during their turn (menus, actions)

  // === Accessibility ===
  enableKeyboardNav: boolean;  // Tab through board locations, Space/Enter to travel

  // Note: Dark mode, music, and SFX have their own dedicated storage/managers.
  // They are surfaced in the OptionsMenu UI but managed by their own systems.
}

const DEFAULT_OPTIONS: GameOptions = {
  // Gameplay
  enableAging: false,           // Off by default — opt-in feature
  enableWeatherEvents: true,
  enableFestivals: true,
  enablePermadeath: true,
  enableHexesCurses: false,     // Off by default — opt-in rivalry feature
  enableAdaptiveAI: true,       // On by default — keeps matches competitive; disable for fixed difficulty

  // Display
  environmentDetail: 'full',
  cloudShadowIntensity: 1,
  showEventAnimations: true,
  compactUI: false,
  showTurnNotifications: true,
  borderStyle: 'none',          // Default: no decorative borders
  textSize: 'small',            // Default: small (original size)

  // Game Speed
  autoEndTurn: false,

  // Opponent Visibility
  showOpponentActions: false,   // Off by default — opt-in transparency feature

  // Accessibility
  enableKeyboardNav: false,     // Off by default — opt-in keyboard navigation
};

let cachedOptions: GameOptions | null = null;

/** Load options from localStorage (with defaults for missing keys). */
export function loadGameOptions(): GameOptions {
  if (cachedOptions) return cachedOptions;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedOptions = { ...DEFAULT_OPTIONS };
      return cachedOptions;
    }
    const stored = JSON.parse(raw);
    // Merge with defaults to handle new options added in future versions
    const merged: GameOptions = { ...DEFAULT_OPTIONS, ...stored };
    cachedOptions = merged;
    return merged;
  } catch {
    cachedOptions = { ...DEFAULT_OPTIONS };
    return cachedOptions;
  }
}

/** Save options to localStorage. */
export function saveGameOptions(options: GameOptions): void {
  cachedOptions = { ...options };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    // Ignore storage errors (e.g., quota exceeded)
  }
  // Notify subscribers
  for (const cb of listeners) cb();
}

/** Update a single option. */
export function setGameOption<K extends keyof GameOptions>(key: K, value: GameOptions[K]): void {
  const current = loadGameOptions();
  saveGameOptions({ ...current, [key]: value });
}

/** Get a single option value (non-React, for use in game logic). */
export function getGameOption<K extends keyof GameOptions>(key: K): GameOptions[K] {
  return loadGameOptions()[key];
}

/** Reset all options to defaults. */
export function resetGameOptions(): void {
  saveGameOptions({ ...DEFAULT_OPTIONS });
}

// === Subscription system (for React hook) ===
type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeGameOptions(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export { DEFAULT_OPTIONS };
