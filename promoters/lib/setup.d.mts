import type { ClientBase } from 'pg';
export function migrate(client: ClientBase, log?: (m: string) => void): Promise<void>;
export function liveSetup(client: ClientBase, log?: (m: string) => void): Promise<void>;
export const TEAM_NAMES: string[];
export function ensureCountryTeams(q: (sql: string, params?: unknown[]) => Promise<unknown>, iso: string): Promise<void>;
