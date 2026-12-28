// PartyKit server for public game room listing and the community world leaderboard.
// The leaderboard is intentionally labelled unverified in the client because game state
// is client-authoritative. Server validation here limits malformed/spam submissions only.
//
// Deploy:  npx partykit deploy
// Dev:     npx partykit dev   (connects on localhost:1999)

import type * as Party from "partykit/server";
import {
  sanitizeWorldScoreEntries,
  sanitizeWorldScoreSubmission,
  sortWorldScores,
  type WorldLeaderboardIncomingMessage,
  type WorldLeaderboardOutgoingMessage,
  type WorldScoreEntry,
} from "../src/network/worldLeaderboardProtocol";

export interface GameListing {
  roomCode: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  goals: {
    wealth: number;
    happiness: number;
    education: number;
    career: number;
  };
  hasAI: boolean;
  createdAt: number;
}

type ListingIncomingMessage =
  | { type: "register"; listing: Omit<GameListing, "createdAt"> }
  | { type: "unregister"; roomCode: string }
  | { type: "update"; roomCode: string; playerCount: number };

type IncomingMessage = ListingIncomingMessage | WorldLeaderboardIncomingMessage;
type ListingOutgoingMessage = { type: "listings"; games: GameListing[] };

const LISTING_STORAGE_KEY = "listings";
const LISTING_MAX_AGE_MS = 5 * 60 * 1000;
const MAX_ACTIVE_LISTINGS = 100;
const MAX_REGISTRATIONS_PER_MINUTE = 10;
const REGISTRATION_WINDOW_MS = 60 * 1000;
const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;
const WORLD_SCORE_STORAGE_KEY = "world-high-scores-v1";
const MAX_WORLD_SCORES = 100;
const DEFAULT_WORLD_SCORE_LIMIT = 25;
const MAX_SUBMISSIONS_PER_HOUR = 5;
const SUBMISSION_WINDOW_MS = 60 * 60 * 1000;
const submissionTimes = new WeakMap<object, number[]>();
const registrationTimes = new WeakMap<object, number[]>();
const roomOwners = new WeakMap<Party.Room, Map<string, string>>();

function getOwnerMap(room: Party.Room): Map<string, string> {
  let owners = roomOwners.get(room);
  if (!owners) {
    owners = new Map<string, string>();
    roomOwners.set(room, owners);
  }
  return owners;
}

function canRegisterListing(connection: Party.Connection): boolean {
  const now = Date.now();
  const recent = (registrationTimes.get(connection) ?? [])
    .filter(timestamp => now - timestamp < REGISTRATION_WINDOW_MS);
  if (recent.length >= MAX_REGISTRATIONS_PER_MINUTE) {
    registrationTimes.set(connection, recent);
    return false;
  }
  recent.push(now);
  registrationTimes.set(connection, recent);
  return true;
}

function isBoundedGoal(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

export function sanitizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  return ROOM_CODE_PATTERN.test(trimmed) ? trimmed : null;
}

export function sanitizeGameListing(raw: unknown): Omit<GameListing, "createdAt"> | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  const roomCode = sanitizeRoomCode(candidate.roomCode);
  if (!roomCode) return null;

  if (typeof candidate.hostName !== "string") return null;
  const hostName = candidate.hostName.trim().slice(0, 32);
  if (!hostName) return null;

  const maxPlayers = Number(candidate.maxPlayers);
  const playerCount = Number(candidate.playerCount);
  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 8) return null;
  if (!Number.isInteger(playerCount) || playerCount < 1 || playerCount > maxPlayers) return null;

  const goalsRaw = candidate.goals;
  if (!goalsRaw || typeof goalsRaw !== "object") return null;
  const goalsObj = goalsRaw as Record<string, unknown>;
  if (
    !isBoundedGoal(goalsObj.wealth, 1_000_000) ||
    !isBoundedGoal(goalsObj.happiness, 1000) ||
    !isBoundedGoal(goalsObj.education, 1000) ||
    !isBoundedGoal(goalsObj.career, 1000)
  ) {
    return null;
  }

  return {
    roomCode,
    hostName,
    playerCount,
    maxPlayers,
    goals: {
      wealth: Math.round(goalsObj.wealth),
      happiness: Math.round(goalsObj.happiness),
      education: Math.round(goalsObj.education),
      career: Math.round(goalsObj.career),
    },
    hasAI: Boolean(candidate.hasAI),
  };
}

async function getListings(room: Party.Room): Promise<GameListing[]> {
  const stored = await room.storage.get<GameListing[]>(LISTING_STORAGE_KEY);
  if (!stored) return [];
  const now = Date.now();
  return stored.filter(listing => now - listing.createdAt < LISTING_MAX_AGE_MS);
}

async function saveAndBroadcastListings(
  room: Party.Room,
  listings: GameListing[],
): Promise<void> {
  await room.storage.put(LISTING_STORAGE_KEY, listings);
  const message: ListingOutgoingMessage = { type: "listings", games: listings };
  room.broadcast(JSON.stringify(message));
}

async function getWorldScores(room: Party.Room): Promise<WorldScoreEntry[]> {
  const stored = await room.storage.get<unknown[]>(WORLD_SCORE_STORAGE_KEY);
  return stored
    ? sortWorldScores(sanitizeWorldScoreEntries(stored)).slice(0, MAX_WORLD_SCORES)
    : [];
}

function clampLeaderboardLimit(limit: unknown): number {
  const parsed = Number(limit);
  if (!Number.isInteger(parsed)) return DEFAULT_WORLD_SCORE_LIMIT;
  return Math.min(MAX_WORLD_SCORES, Math.max(1, parsed));
}

function createWorldScoreId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function canSubmitScore(connection: Party.Connection): boolean {
  const now = Date.now();
  const recent = (submissionTimes.get(connection) ?? [])
    .filter(timestamp => now - timestamp < SUBMISSION_WINDOW_MS);
  if (recent.length >= MAX_SUBMISSIONS_PER_HOUR) {
    submissionTimes.set(connection, recent);
    return false;
  }
  recent.push(now);
  submissionTimes.set(connection, recent);
  return true;
}

function sendWorldScores(
  connection: Party.Connection,
  scores: WorldScoreEntry[],
  options: Pick<WorldLeaderboardOutgoingMessage, "acceptedSubmissionId" | "error"> = {},
): void {
  const message: WorldLeaderboardOutgoingMessage = {
    type: "world-leaderboard",
    scores,
    ...options,
  };
  connection.send(JSON.stringify(message));
}

async function handleLeaderboardMessage(
  data: WorldLeaderboardIncomingMessage,
  connection: Party.Connection,
  room: Party.Room,
): Promise<void> {
  const scores = await getWorldScores(room);

  if (data.type === "leaderboard-get") {
    sendWorldScores(connection, scores.slice(0, clampLeaderboardLimit(data.limit)));
    return;
  }

  const submission = sanitizeWorldScoreSubmission(data.entry);
  if (!submission) {
    sendWorldScores(connection, scores.slice(0, DEFAULT_WORLD_SCORE_LIMIT), {
      error: "invalid-submission",
    });
    return;
  }

  // Retry-safe/idempotent: a repeated submission ID returns success without adding a copy.
  if (scores.some(score => score.submissionId === submission.submissionId)) {
    sendWorldScores(connection, scores.slice(0, DEFAULT_WORLD_SCORE_LIMIT), {
      acceptedSubmissionId: submission.submissionId,
    });
    return;
  }

  if (!canSubmitScore(connection)) {
    sendWorldScores(connection, scores.slice(0, DEFAULT_WORLD_SCORE_LIMIT), {
      error: "rate-limited",
    });
    return;
  }

  const entry: WorldScoreEntry = {
    ...submission,
    id: createWorldScoreId(),
    submittedAt: Date.now(),
  };
  const updated = sortWorldScores([entry, ...scores]).slice(0, MAX_WORLD_SCORES);
  await room.storage.put(WORLD_SCORE_STORAGE_KEY, updated);

  const broadcast: WorldLeaderboardOutgoingMessage = {
    type: "world-leaderboard",
    scores: updated,
  };
  room.broadcast(JSON.stringify(broadcast));
  sendWorldScores(connection, updated, {
    acceptedSubmissionId: submission.submissionId,
  });
}

export default {
  async onConnect(connection: Party.Connection, room: Party.Room) {
    // Public room-browser clients expect the current listings immediately.
    // Leaderboard clients ignore this message and issue an explicit leaderboard-get,
    // which guarantees that their requested result limit is respected.
    const listings = await getListings(room);
    const listingMessage: ListingOutgoingMessage = { type: "listings", games: listings };
    connection.send(JSON.stringify(listingMessage));
  },

  async onMessage(message: string | ArrayBuffer | ArrayBufferView, connection: Party.Connection, room: Party.Room) {
    if (typeof message !== "string") return;
    let data: IncomingMessage;
    try {
      data = JSON.parse(message) as IncomingMessage;
    } catch {
      return;
    }

    if (data.type === "leaderboard-get" || data.type === "leaderboard-submit") {
      await handleLeaderboardMessage(data, connection, room);
      return;
    }

    let listings = await getListings(room);
    const owners = getOwnerMap(room);
    const activeCodes = new Set(listings.map(listing => listing.roomCode));
    for (const code of [...owners.keys()]) {
      if (!activeCodes.has(code)) owners.delete(code);
    }

    if (data.type === "register") {
      const sanitized = sanitizeGameListing(data.listing);
      if (!sanitized) return;
      const existingOwner = owners.get(sanitized.roomCode);
      if (existingOwner && existingOwner !== connection.id) return;
      if (!existingOwner && !canRegisterListing(connection)) return;
      listings = listings.filter(listing => listing.roomCode !== sanitized.roomCode);
      if (listings.length >= MAX_ACTIVE_LISTINGS) {
        listings = listings.slice(listings.length - MAX_ACTIVE_LISTINGS + 1);
      }
      listings.push({ ...sanitized, createdAt: Date.now() });
      owners.set(sanitized.roomCode, connection.id);
      await saveAndBroadcastListings(room, listings);
      return;
    }

    if (data.type === "unregister") {
      const roomCode = sanitizeRoomCode(data.roomCode);
      if (!roomCode) return;
      if (owners.get(roomCode) !== connection.id) return;
      owners.delete(roomCode);
      listings = listings.filter(listing => listing.roomCode !== roomCode);
      await saveAndBroadcastListings(room, listings);
      return;
    }

    if (data.type === "update") {
      const roomCode = sanitizeRoomCode(data.roomCode);
      const nextCount = Number(data.playerCount);
      if (!roomCode || !Number.isInteger(nextCount) || nextCount < 1) return;
      if (owners.get(roomCode) !== connection.id) return;
      let changed = false;
      listings = listings.map(listing => {
        if (listing.roomCode !== roomCode) return listing;
        const clamped = Math.min(listing.maxPlayers, nextCount);
        changed = true;
        return { ...listing, playerCount: clamped };
      });
      if (changed) {
        await saveAndBroadcastListings(room, listings);
      }
    }
  },

  async onClose(connection: Party.Connection, room: Party.Room) {
    const owners = getOwnerMap(room);
    const ownedCodes: string[] = [];
    for (const [code, ownerId] of owners.entries()) {
      if (ownerId === connection.id) ownedCodes.push(code);
    }
    for (const code of ownedCodes) owners.delete(code);
    const listings = await getListings(room);
    const remaining = ownedCodes.length > 0
      ? listings.filter(listing => !ownedCodes.includes(listing.roomCode))
      : listings;
    if (remaining.length !== listings.length) {
      await saveAndBroadcastListings(room, remaining);
    } else {
      await room.storage.put(LISTING_STORAGE_KEY, remaining);
    }
  },
} satisfies Party.PartyKitServer;
