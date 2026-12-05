/** Statut d'une dependance verifiee par l'API. */
export type CheckStatus = 'ok' | 'down' | 'degraded' | 'unknown';

/** Reponse de l'endpoint GET /api/health. */
export interface HealthReport {
  status: 'ok' | 'degraded' | 'down';
  service: string;
  environment: string;
  version: string;
  checks: {
    database: CheckStatus;
    redis: CheckStatus;
  };
  timestamp: string;
}
