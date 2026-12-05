import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { CheckStatus, HealthReport } from './core/models/health.model';
import { HealthService } from './core/services/health.service';

interface CheckView {
  key: string;
  label: string;
  description: string;
  icon: string;
  status: CheckStatus;
}

interface StackItem {
  name: string;
  role: string;
  icon: string;
}

/**
 * Composant racine de la console NtemCloud.
 * Module 1 : page d'accueil du squelette avec verification de sante de la stack.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  private readonly healthService = inject(HealthService);

  /** Dernier rapport de sante recu, ou null avant la premiere reponse. */
  readonly report = signal<HealthReport | null>(null);
  readonly loading = signal(true);
  readonly checkedAt = signal<Date | null>(null);

  /** Briques techniques du module 1, affichees sur la page. */
  readonly stack: StackItem[] = [
    { name: 'Angular 18', role: 'Console Material', icon: 'web' },
    { name: 'Laravel 11', role: 'API sécurisée', icon: 'api' },
    { name: 'PostgreSQL 16', role: 'Données & JSONB', icon: 'storage' },
    { name: 'Redis & Horizon', role: 'Files de build', icon: 'bolt' },
    { name: 'Traefik v3', role: 'HTTPS automatique', icon: 'alt_route' },
    { name: 'Docker', role: 'Conteneurs isolés', icon: 'deployed_code' },
    { name: 'MinIO', role: 'Artefacts & APK', icon: 'cloud' },
  ];

  readonly year = new Date().getFullYear();

  /** Lignes du tableau de sante, recalculees a chaque rapport. */
  readonly checks = computed<CheckView[]>(() => {
    const report = this.report();

    return [
      {
        key: 'api',
        label: 'API Laravel',
        description: 'Application PHP 8.3 derriere php-fpm',
        icon: 'dns',
        status: report ? (report.status === 'ok' ? 'ok' : report.status) : 'unknown',
      },
      {
        key: 'database',
        label: 'PostgreSQL',
        description: 'Base de donnees principale',
        icon: 'storage',
        status: report?.checks.database ?? 'unknown',
      },
      {
        key: 'redis',
        label: 'Redis',
        description: 'Cache, sessions et files Horizon',
        icon: 'bolt',
        status: report?.checks.redis ?? 'unknown',
      },
    ];
  });

  readonly globalStatus = computed<CheckStatus>(() => {
    const report = this.report();

    if (!report) {
      return 'unknown';
    }

    return report.status === 'ok' ? 'ok' : report.status;
  });

  readonly globalLabel = computed(() => {
    switch (this.globalStatus()) {
      case 'ok':
        return 'Tous les services répondent';
      case 'degraded':
        return 'Service dégradé';
      case 'down':
        return 'API injoignable';
      default:
        return 'Vérification en cours';
    }
  });

  ngOnInit(): void {
    this.refresh();
  }

  /** Relance la verification de sante de la plateforme. */
  refresh(): void {
    this.loading.set(true);
    this.healthService.check().subscribe((report) => {
      this.report.set(report);
      this.checkedAt.set(new Date());
      this.loading.set(false);
    });
  }

  /** Libelle lisible d'un statut technique. */
  statusText(status: CheckStatus): string {
    switch (status) {
      case 'ok':
        return 'Opérationnel';
      case 'degraded':
        return 'Dégradé';
      case 'down':
        return 'Indisponible';
      default:
        return 'En attente';
    }
  }

  /** Icone associee a un statut. */
  statusIcon(status: CheckStatus): string {
    switch (status) {
      case 'ok':
        return 'check_circle';
      case 'degraded':
      case 'down':
        return 'error_outline';
      default:
        return 'pending';
    }
  }

  /** Heure de la derniere verification, formatee en francais. */
  formattedCheckTime(): string {
    const date = this.checkedAt();

    return date ? date.toLocaleTimeString('fr-FR') : '--:--:--';
  }
}
