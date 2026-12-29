import { beforeEach, describe, expect, it } from 'vitest';
import type { Player } from '@/types/game.types';
import { AI_PERSONALITIES, DIFFICULTY_SETTINGS, type GoalProgress } from '../types';
import { getWeakestGoal } from '../strategy';
import {
  getWorkValuePerHour,
  identifyNeededVisits,
  planTurnRoute,
  getPlannedRouteBonus,
} from '../turnPlanner';
import {
  recordPerformance,
  calculateAdjustment,
  getCurrentGap,
  resetPerformanceHistory,
} from '../difficultyAdjuster';

function makePlayer(overrides: Partial<Player> = {}): Player {
  const base: Record<string, unknown> = {
    id: 'ai-grimwald',
    name: 'Grimwald',
    isAI: true,
    isGameOver: false,
    gold: 100,
    savings: 0,
    investments: 0,
    loanAmount: 0,
    stocks: {},
    happiness: 50,
    health: 100,
    maxHealth: 100,
    foodLevel: 80,
    clothingCondition: 70,
    experience: 0,
    dependability: 0,
    completedDegrees: [],
    degreeProgress: {},
    currentJob: 'floor-sweeper',
    currentWage: 8,
    currentLocation: 'slums',
    housing: 'slums',
    lockedRent: 0,
    weeksSinceRent: 0,
    timeRemaining: 60,
    hasGuildPass: false,
    guildRank: 1,
    activeQuest: null,
    completedQuests: 0,
    dungeonFloorsCleared: [],
    durables: {},
    appliances: {},
    hexScrolls: [],
    activeCurses: [],
  };
  return { ...base, ...overrides } as unknown as Player;
}

function makeProgress(overrides: Partial<{
  wealth: number;
  happiness: number;
  education: number;
  career: number;
  adventure: number;
  adventureTarget: number;
}> = {}): GoalProgress {
  const {
    wealth = 0.2,
    happiness = 0.2,
    education = 0.2,
    career = 0.2,
    adventure = 0,
    adventureTarget = 0,
  } = overrides;
  return {
    wealth: { current: wealth * 5000, target: 5000, progress: wealth },
    happiness: { current: happiness * 100, target: 100, progress: happiness },
    education: { current: education * 45, target: 45, progress: education },
    career: { current: career * 75, target: 75, progress: career },
    adventure: { current: adventure * Math.max(1, adventureTarget), target: adventureTarget, progress: adventureTarget > 0 ? adventure : 1 },
    overall: (wealth + happiness + education + career) / 4,
  };
}

describe('turnPlanner fixes and route planning', () => {
  it('returns the hourly wage directly in getWorkValuePerHour', () => {
    const player = makePlayer({ currentJob: 'floor-sweeper', currentWage: 12 });
    expect(getWorkValuePerHour(player)).toBe(12);
  });

  it('sends low-clothing AI to armory (not general-store) and gives diminishing shift value', () => {
    const player = makePlayer({
      currentJob: 'floor-sweeper',
      currentWage: 10,
      clothingCondition: 20,
      gold: 150,
      timeRemaining: 60,
    });
    const visits = identifyNeededVisits(
      player,
      DIFFICULTY_SETTINGS.hard,
      makeProgress(),
      { wealth: 5000, happiness: 100, education: 45, career: 75 },
      0,
      1,
      [],
      AI_PERSONALITIES.grimwald,
    );

    const clothingVisit = visits.find(v => v.reason === 'Buy clothing');
    expect(clothingVisit?.location).toBe('armory');

    const shifts = visits.filter(v => v.reason.startsWith('Work shift'));
    expect(shifts.length).toBeGreaterThanOrEqual(2);
    expect(shifts[0].value).toBeGreaterThan(shifts[1].value);
  });

  it('plans a multi-stop route and awards bounded route bonuses to the first two stops', () => {
    const player = makePlayer({
      currentLocation: 'slums',
      currentJob: null,
      foodLevel: 20,
      gold: 200,
      timeRemaining: 40,
    });
    const visits = identifyNeededVisits(
      player,
      DIFFICULTY_SETTINGS.hard,
      makeProgress(),
      { wealth: 5000, happiness: 100, education: 45, career: 75 },
      0,
      1,
      [],
      AI_PERSONALITIES.seraphina,
    );
    const plan = planTurnRoute('slums', visits, 40, 0);
    expect(plan.visits.length).toBeGreaterThanOrEqual(2);
    expect(getPlannedRouteBonus(plan, plan.visits[0].location)).toBe(12);
    expect(getPlannedRouteBonus(plan, plan.visits[1].location)).toBe(5);
    expect(getPlannedRouteBonus(null, 'guild-hall')).toBe(0);
  });
});

describe('difficultyAdjuster stock valuation fix', () => {
  beforeEach(() => {
    resetPerformanceHistory();
  });

  it('includes stock holdings when comparing human and AI progress', () => {
    const goals = { wealth: 2000, happiness: 100, education: 45, career: 75 };
    const stockPrices = { 'crown-bonds': 200 };
    const ai = makePlayer({ id: 'ai-grimwald', gold: 500, happiness: 50, dependability: 30 });
    const human = makePlayer({
      id: 'human-1',
      isAI: false,
      gold: 100,
      stocks: { 'crown-bonds': 10 }, // 2000g in stocks -> 100% wealth goal!
      happiness: 50,
      dependability: 30,
    });

    for (const week of [5, 6, 7]) {
      recordPerformance(ai, [human], goals, week, stockPrices);
    }

    // Human is clearly ahead thanks to stock holdings, so gap must be positive
    expect(getCurrentGap('ai-grimwald')).toBeGreaterThan(0.1);
    const adj = calculateAdjustment('ai-grimwald');
    expect(adj.active).toBe(true);
    expect(adj.mistakeMultiplier).toBeLessThan(1.0);
  });
});

describe('personality goal tiebreaking', () => {
  it('uses preferredGoal when it is within 6% of the weakest goal', () => {
    const closeProgress = makeProgress({
      wealth: 0.25,
      happiness: 0.5,
      education: 0.29, // within 0.06 of weakest (0.25)
      career: 0.5,
    });

    expect(getWeakestGoal(closeProgress, 'education')).toBe('education');
    expect(getWeakestGoal(closeProgress, 'wealth')).toBe('wealth');
  });

  it('ignores preferredGoal if another goal is much further behind', () => {
    const lopsidedProgress = makeProgress({
      wealth: 0.1,
      happiness: 0.6,
      education: 0.45,
      career: 0.6,
    });

    expect(getWeakestGoal(lopsidedProgress, 'education')).toBe('wealth');
  });
});
