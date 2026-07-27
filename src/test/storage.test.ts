import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock the supabase client (using vi.hoisted for factory) ──
const {
  mockSelect,
  mockDelete,
  mockInsert,
  mockUpsert,
  mockEq,
  mockOrder,
  mockMaybeSingle,
  mockFrom,
} = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockDelete = vi.fn();
  const mockInsert = vi.fn();
  const mockUpsert = vi.fn();
  const mockEq = vi.fn();
  const mockOrder = vi.fn();
  const mockMaybeSingle = vi.fn();
  const mockFrom = vi.fn();

  return { mockSelect, mockDelete, mockInsert, mockUpsert, mockEq, mockOrder, mockMaybeSingle, mockFrom };
});

// Chainable query builder mock
function createQueryChain() {
  const chain: Record<string, any> = {};
  chain.select = mockSelect.mockReturnValue(chain);
  chain.delete = mockDelete.mockReturnValue(chain);
  chain.insert = mockInsert.mockReturnValue(chain);
  chain.upsert = mockUpsert.mockReturnValue(chain);
  chain.eq = mockEq.mockReturnValue(chain);
  chain.order = mockOrder.mockReturnValue(chain);
  chain.maybeSingle = mockMaybeSingle;
  return chain;
}

const queryChain = createQueryChain();
mockFrom.mockReturnValue(queryChain);

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: mockFrom,
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn(),
    })),
    removeChannel: vi.fn(),
    rpc: vi.fn().mockResolvedValue({ error: null }),
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
  }),
}));

// Now import the functions to test
import { saveState, loadState } from '../data/storage';
import * as supabaseModule from '../data/supabase';

// ── Helpers ────────────────────────────────────────────────

function setupUpsertMock() {
  mockUpsert.mockResolvedValue({ error: null });
  // Mock the "get existing items" query to return empty
  mockSelect.mockImplementation(() => ({
    eq: () => ({
      data: [],
      error: null,
    }),
  }));
  mockDelete.mockReturnValue({ eq: () => ({ eq: () => ({ error: null }) }) });
}

describe('Storage sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupUpsertMock();
    vi.spyOn(supabaseModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(supabaseModule, 'getDeviceId').mockReturnValue('test-device-id');
    vi.spyOn(supabaseModule, 'getCachedUserId').mockReturnValue('test-device-id');
    vi.spyOn(supabaseModule, 'isCachedAuth').mockReturnValue(false);
    vi.spyOn(supabaseModule, 'setCachedUser').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('saveState', () => {
    it('builds workout items with correct app-level IDs', async () => {
      mockUpsert.mockResolvedValue({ error: null });
      mockSelect.mockImplementation(() => ({
        eq: () => ({ data: [], error: null }),
      }));

      await saveState({
        config: {
          WorkoutA: [{ id: 'a1', name: 'Push-ups', sets: 3, target: '12-15', trackType: 'weight', desc: '' }],
        },
        workoutState: { WorkoutA: { currentReps: 11, lowWeight: 25, highWeight: 35 } },
        workoutDays: { WorkoutA: ['Mon', 'Wed'] },
        workoutIcons: { WorkoutA: '💪' },
        exerciseWeightPrefs: {},
        setTargetTimes: {},
        progressDate: '2026-07-27',
      });

      // Should have upserted items
      expect(mockUpsert).toHaveBeenCalled();
    });

    it('always includes device_id in saved items', async () => {
      mockUpsert.mockResolvedValue({ error: null });
      mockSelect.mockImplementation(() => ({
        eq: () => ({ data: [], error: null }),
      }));

      let savedItem: any = null;
      mockUpsert.mockImplementation((item: any) => {
        savedItem = item;
        return { error: null };
      });

      await saveState({
        config: {
          WorkoutA: [{ id: 'a1', name: 'Push-ups', sets: 3, target: '12-15', trackType: 'weight', desc: '' }],
        },
        workoutState: { WorkoutA: { currentReps: 11, lowWeight: 25, highWeight: 35 } },
        workoutDays: {},
        workoutIcons: {},
        exerciseWeightPrefs: {},
        setTargetTimes: {},
        progressDate: '2026-07-27',
      });

      expect(savedItem).not.toBeNull();
      expect(savedItem.device_id).toBe('test-device-id');
    });

    it('includes user_id in saved items when authenticated', async () => {
      vi.spyOn(supabaseModule, 'isCachedAuth').mockReturnValue(true);
      vi.spyOn(supabaseModule, 'getCachedUserId').mockReturnValue('auth-user-123');

      mockUpsert.mockResolvedValue({ error: null });
      mockSelect.mockImplementation(() => ({
        eq: () => ({ data: [], error: null }),
      }));

      let savedItem: any = null;
      mockUpsert.mockImplementation((item: any) => {
        savedItem = item;
        return { error: null };
      });

      await saveState({
        config: {
          WorkoutA: [{ id: 'a1', name: 'Push-ups', sets: 3, target: '12-15', trackType: 'weight', desc: '' }],
        },
        workoutState: { WorkoutA: { currentReps: 11, lowWeight: 25, highWeight: 35 } },
        workoutDays: {},
        workoutIcons: {},
        exerciseWeightPrefs: {},
        setTargetTimes: {},
        progressDate: '2026-07-27',
      });

      expect(savedItem).not.toBeNull();
      expect(savedItem.device_id).toBe('test-device-id');
      expect(savedItem.user_id).toBe('auth-user-123');
    });

    it('deletes stale items not in current set', async () => {
      mockUpsert.mockResolvedValue({ error: null });
      mockDelete.mockReturnValue({ eq: () => ({ eq: () => ({ error: null }) }) });

      // Mock existing items: one stale, one current
      mockSelect.mockImplementation(() => ({
        eq: () => ({
          data: [
            { id: 'wk-WorkoutA' },
            { id: 'wk-OldWorkout' }, // stale — will be deleted
          ],
          error: null,
        }),
      }));

      await saveState({
        config: { WorkoutA: [] },
        workoutState: {},
        workoutDays: {},
        workoutIcons: {},
        exerciseWeightPrefs: {},
        setTargetTimes: {},
        progressDate: '2026-07-27',
      });

      expect(mockDelete).toHaveBeenCalled();
    });
  });

  describe('loadState', () => {
    it('falls back to device_id when no profile found by user_id', async () => {
      vi.spyOn(supabaseModule, 'isCachedAuth').mockReturnValue(true);
      vi.spyOn(supabaseModule, 'getCachedUserId').mockReturnValue('auth-user-123');

      let queryCallCount = 0;
      mockFrom.mockImplementation((table: string) => {
        queryCallCount++;
        if (table === 'profiles') {
          if (queryCallCount <= 3) {
            // First call (by user_id): return null
            mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
          } else {
            // Fallback call (by device_id): return profile
            mockMaybeSingle.mockResolvedValueOnce({
              data: {
                device_id: 'test-device-id',
                user_id: null,
                theme: 'dark',
                active_view: 'WorkoutA',
                progress_date: '',
                last_compress_month: '',
                workout_history: [],
              },
              error: null,
            });
          }
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: mockMaybeSingle,
              order: () => ({ data: [], error: null }),
              eq: () => ({ data: [], error: null }),
            }),
          }),
        };
      });

      const result = await loadState();
      // Should have found the fallback profile
      expect(result).not.toBeNull();
    });
  });
});
