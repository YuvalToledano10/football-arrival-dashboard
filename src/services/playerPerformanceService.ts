import { mockPerformanceProfiles } from '../data/mockPerformanceProfiles';
import type { PlayerPerformanceProfile } from '../types/football';

export interface PlayerPerformanceService {
  getPlayerPerformance(profileId: string): Promise<PlayerPerformanceProfile>;
}

export class PerformanceProfileNotFoundError extends Error {
  constructor(profileId: string) {
    super(`No performance profile found for ${profileId}`);
    this.name = 'PerformanceProfileNotFoundError';
  }
}

class MockPlayerPerformanceService implements PlayerPerformanceService {
  async getPlayerPerformance(profileId: string): Promise<PlayerPerformanceProfile> {
    await new Promise((resolve) => window.setTimeout(resolve, 280));
    const profile = mockPerformanceProfiles[profileId];

    if (!profile) {
      throw new PerformanceProfileNotFoundError(profileId);
    }

    return { ...profile };
  }
}

// Replace this instance with an HTTP-backed implementation when the external
// performance API is ready. Components only depend on the interface above.
export const playerPerformanceService: PlayerPerformanceService =
  new MockPlayerPerformanceService();
