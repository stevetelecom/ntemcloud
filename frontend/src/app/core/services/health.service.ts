import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, timeout } from 'rxjs';

import { HealthReport } from '../models/health.model';

/**
 * Base de l'API.
 * En production, la console et l'API partagent le meme domaine via Traefik :
 * les requetes relatives /api sont donc servies sans CORS.
 * En developpement, le proxy Angular (proxy.conf.json) relaie vers Laravel.
 */
const API_BASE_URL = '';

/** Service de verification de sante de la plateforme. */
@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly http = inject(HttpClient);

  /**
   * Interroge l'API. En cas d'erreur reseau, retourne un rapport degrade
   * afin que l'interface reste utilisable et informative.
   */
  check(): Observable<HealthReport> {
    return this.http.get<HealthReport>(`${API_BASE_URL}/api/health`).pipe(
      timeout(8000),
      catchError(() =>
        of<HealthReport>({
          status: 'down',
          service: 'NtemCloud',
          environment: 'inconnu',
          version: 'v1',
          checks: { database: 'unknown', redis: 'unknown' },
          timestamp: new Date().toISOString(),
        }),
      ),
    );
  }
}
