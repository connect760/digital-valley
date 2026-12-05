export function schemaName(): string;
export function sslFor(url: string): false | { rejectUnauthorized: boolean };
export function databaseUrl(): Promise<string>;
export function scriptClient(): Promise<import('pg').Client>;
export function bootstrapAdmin(): Promise<{ email: string; password?: string; passwordHash?: string; temporary: boolean } | null>;
export function hasDatabaseConfig(): boolean;
