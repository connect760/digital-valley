import type { ClientBase } from 'pg';
export function migrate(client: ClientBase, log?: (m: string) => void): Promise<void>;
export function liveSetup(client: ClientBase, log?: (m: string) => void): Promise<void>;
