import { PLAYER_RULE_TEXT, PLAYER_RULE_VALUES } from '@/data/playerFacingRules';

export interface TutorialStep {
  title: string;
  content: string;
  tip?: string;
}

/** Compact rule reference retained as a fallback beside the guided tutorial. */
export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome to Guild Life!',
    content: `You are building a life in Guildholm. Reach every enabled victory goal: Wealth, Happiness, Education, Career and, when selected, Adventure. You have ${PLAYER_RULE_VALUES.turnHours} hours each turn.`,
    tip: 'Click a building to travel. Open the Goals panel whenever you are unsure what still counts toward victory.',
  },
  {
    title: 'Get Hired, Then Work',
    content: 'Visit the Guild Hall to apply for a job. After you are hired, work at that job’s actual location. Work earns gold, Experience and Dependability; skipping work while employed can reduce Dependability.',
    tip: 'Entry-level work has few requirements. Better jobs need education, experience, dependability and suitable clothing.',
  },
  {
    title: 'Housing and Rent',
    content: PLAYER_RULE_TEXT.rent,
    tip: 'Your starting room in The Slums is cheap but vulnerable to burglary. Noble Heights is safer and gives weekly Happiness.',
  },
  {
    title: 'Food and Clothing',
    content: `${PLAYER_RULE_TEXT.food} If you begin a turn without food, ${PLAYER_RULE_TEXT.starvation}`,
    tip: `Clothing wears by ${PLAYER_RULE_VALUES.clothingDegradationPerWeek} condition each week. Worn clothing can block you from working before it reaches 0.`,
  },
  {
    title: 'Movement and Time',
    content: PLAYER_RULE_TEXT.movement,
    tip: 'Shopping and banking are usually free once you arrive, while work, study, healing, gambling and dungeon encounters use time.',
  },
  {
    title: 'Education and Career',
    content: `${PLAYER_RULE_TEXT.education} ${PLAYER_RULE_TEXT.career}`,
    tip: `Graduation also gives +${PLAYER_RULE_VALUES.graduationHappiness} Happiness, +${PLAYER_RULE_VALUES.graduationDependability} Dependability and raises the Experience and Dependability caps.`,
  },
  {
    title: 'Savings, The Broker and Loans',
    content: `${PLAYER_RULE_TEXT.wealthFormula} ${PLAYER_RULE_TEXT.broker} ${PLAYER_RULE_TEXT.loans}`,
    tip: 'Bank cash you do not need immediately. Savings cannot be taken in a street robbery, but debt subtracts from Wealth.',
  },
  {
    title: 'Quests and the Dungeon',
    content: `A Guild Pass costs ${PLAYER_RULE_VALUES.guildPassCost}g and is required for Guild quests and bounties. The Cave has six floors with increasing gear, education, health and time demands. Dungeon floors can be attempted without a Guild Pass.`,
    tip: 'Retreating keeps part of the run’s earnings. Defeat keeps less, and reaching 0 Health can trigger resurrection or elimination.',
  },
  {
    title: 'Winning the Game',
    content: `${PLAYER_RULE_TEXT.wealthProgress} Education is completed degrees × ${PLAYER_RULE_VALUES.educationPointsPerDegree}. ${PLAYER_RULE_TEXT.career} ${PLAYER_RULE_TEXT.adventure}`,
    tip: 'You must meet all enabled goals together. A rich unemployed adventurer can still have 0 Career.',
  },
];
