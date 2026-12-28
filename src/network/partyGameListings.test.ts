import { describe, expect, it, vi } from 'vitest';
import type * as Party from 'partykit/server';
import server, { sanitizeGameListing, sanitizeRoomCode, type GameListing } from '../../party/gameListings';

function createMockRoom() {
  const storageMap = new Map<string, unknown>();
  const broadcasts: string[] = [];
  const room = {
    storage: {
      get: vi.fn(async (key: string) => storageMap.get(key)),
      put: vi.fn(async (key: string, value: unknown) => {
        storageMap.set(key, value);
      }),
    },
    broadcast: vi.fn((message: string) => {
      broadcasts.push(message);
    }),
  } as unknown as Party.Room;
  return { room, storageMap, broadcasts };
}

function createMockConnection(id: string) {
  const sent: string[] = [];
  const connection = {
    id,
    send: vi.fn((message: string) => {
      sent.push(message);
    }),
  } as unknown as Party.Connection;
  return { connection, sent };
}

const VALID_LISTING: Omit<GameListing, 'createdAt'> = {
  roomCode: 'ABC123',
  hostName: 'Grimwald',
  playerCount: 1,
  maxPlayers: 4,
  goals: { wealth: 5000, happiness: 100, education: 45, career: 75 },
  hasAI: true,
};

describe('party/gameListings server hardening', () => {
  it('validates room codes and listing schemas', () => {
    expect(sanitizeRoomCode('abc123')).toBe('ABC123');
    expect(sanitizeRoomCode('../evil')).toBeNull();
    expect(sanitizeRoomCode('AB')).toBeNull();
    expect(sanitizeGameListing({ ...VALID_LISTING, playerCount: 99 })).toBeNull();
    expect(sanitizeGameListing({ ...VALID_LISTING, hostName: '   ' })).toBeNull();
    expect(sanitizeGameListing({ ...VALID_LISTING, goals: { wealth: -10, happiness: 10, education: 10, career: 10 } })).toBeNull();
  });

  it('ignores non-string binary frames safely', async () => {
    const { room } = createMockRoom();
    const { connection } = createMockConnection('conn-bin');
    await server.onMessage(new ArrayBuffer(8), connection, room);
    expect(room.broadcast).not.toHaveBeenCalled();
  });

  it('enforces per-connection ownership on update, unregister, and overwrite', async () => {
    const { room, storageMap } = createMockRoom();
    const host = createMockConnection('host-1');
    const attacker = createMockConnection('attacker-2');

    await server.onMessage(JSON.stringify({ type: 'register', listing: VALID_LISTING }), host.connection, room);
    const storedAfterRegister = storageMap.get('listings') as GameListing[];
    expect(storedAfterRegister).toHaveLength(1);
    expect(storedAfterRegister[0].roomCode).toBe('ABC123');

    // Another connection cannot overwrite, update, or unregister the host's room.
    await server.onMessage(JSON.stringify({
      type: 'register',
      listing: { ...VALID_LISTING, hostName: 'Hijacker' },
    }), attacker.connection, room);
    await server.onMessage(JSON.stringify({ type: 'update', roomCode: 'ABC123', playerCount: 4 }), attacker.connection, room);
    await server.onMessage(JSON.stringify({ type: 'unregister', roomCode: 'ABC123' }), attacker.connection, room);

    const stillOwned = storageMap.get('listings') as GameListing[];
    expect(stillOwned).toHaveLength(1);
    expect(stillOwned[0].hostName).toBe('Grimwald');
    expect(stillOwned[0].playerCount).toBe(1);

    // The owning connection can update (clamped to maxPlayers) and unregister.
    await server.onMessage(JSON.stringify({ type: 'update', roomCode: 'ABC123', playerCount: 99 }), host.connection, room);
    expect((storageMap.get('listings') as GameListing[])[0].playerCount).toBe(4);

    await server.onMessage(JSON.stringify({ type: 'unregister', roomCode: 'ABC123' }), host.connection, room);
    expect(storageMap.get('listings')).toEqual([]);
  });

  it('removes a host listing when its socket closes', async () => {
    const { room, storageMap } = createMockRoom();
    const host = createMockConnection('host-close');

    await server.onMessage(JSON.stringify({ type: 'register', listing: VALID_LISTING }), host.connection, room);
    expect(storageMap.get('listings')).toHaveLength(1);

    await server.onClose(host.connection, room);
    expect(storageMap.get('listings')).toEqual([]);
  });
});
