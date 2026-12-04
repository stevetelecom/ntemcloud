# NtemCloud — Cahier des charges

Plateforme d'hébergement d'applications web et mobiles (PaaS auto-hébergé).
Projet bonus — examen pratique ESTLC. Rendu : mardi 08/12/2026, 12h00.
Auteur : Mekontso Olivier Steve (stevetelecom). Version 1.0 — 04/12/2026.

## 1. Contexte et objectifs

Déployer une application aujourd'hui exige Nginx, certificats SSL, Docker et CI/CD. NtemCloud réduit cela à : connecter un dépôt GitHub, choisir une branche, et chaque `git push` déclenche build, déploiement et mise en ligne en HTTPS.

Objectifs :
- O1 Héberger des applications web (Laravel, Angular, Node, Spring Boot, statique).
- O2 Héberger des applications mobiles : build d'APK Flutter, page de téléchargement avec QR code, historique des versions, API de mise à jour.
- O3 Déploiement continu : un push sur la branche liée met automatiquement en production.
- O4 Console d'administration moderne (domaines, variables, journaux, métriques, bases de données).
- O5 Sécurité : isolation des conteneurs, secrets chiffrés, protection XSS/SQLi.

Hors périmètre v1 : Kubernetes, multi-région, facturation réelle (simulée).

## 2. Étude de l'existant

Sources consultées : comparatifs 2026 (site Coolify, DEV Community, Contabo). Les dépôts ci-dessous sont à parcourir pour s'inspirer de l'architecture (voir section 11).

| Solution | Dépôt GitHub | Principe | Points forts | Limites |
|---|---|---|---|---|
| Coolify | coollabsio/coolify | Tableau de bord, connexion SSH aux serveurs, déploiement Docker | Apache-2.0, toutes fonctions gratuites, 280+ services, Compose natif | 2 Go RAM minimum, mises à jour v4 parfois invasives |
| Dokploy | Dokploy/dokploy | Tableau de bord, Docker Swarm, Traefik, sauvegardes | UI moderne, permissions par membre | Licence « source available » : accord commercial pour la production |
| CapRover | caprover/caprover | Docker + Nginx + Let's Encrypt + Swarm | Stable, léger (1 Go RAM), déploiement via CLI | UI vieillissante, Compose expérimental |
| Dokku | dokku/dokku | PaaS en ligne de commande, `git push` | Très léger, simple | Pas d'interface, pas de Compose |
| Kamal | basecamp/kamal | Déploiement depuis le poste, sans plan de contrôle | Minimal | Pas de console, pas multi-utilisateur |

Constat : aucune de ces solutions ne traite nativement l'hébergement d'applications mobiles (distribution d'APK, QR, versions). C'est le point de différenciation de NtemCloud.

Décision : construire un plan de contrôle propre (démontre la maîtrise) en s'appuyant sur des briques éprouvées (Docker, Traefik, Nixpacks). Plan B si le temps manque : installer Coolify sur le VPS comme moteur et développer uniquement la console mobile par-dessus.

## 3. Acteurs

- Visiteur : inscription, connexion.
- Développeur (client) : gère ses projets, déploiements, domaines, variables.
- Administrateur : gère utilisateurs, quotas, serveurs, surveillance globale.

## 4. Exigences fonctionnelles

| ID | Module | Exigence | Priorité |
|---|---|---|---|
| F1 | Auth | Inscription, connexion, JWT + refresh, 2FA TOTP, œil afficher/masquer sur les mots de passe | Haute |
| F2 | Projets | CRUD projets (modals), type : web, API, statique, mobile | Haute |
| F3 | Git | Connexion GitHub (OAuth + GitHub App), liste des dépôts, choix de branche | Haute |
| F4 | CI/CD | Webhook push → file de build → déploiement automatique, rollback en un clic | Haute |
| F5 | Build | Détection auto (Nixpacks) ou Dockerfile ; journaux en temps réel (SSE) | Haute |
| F6 | Domaines | Sous-domaine `projet.ntemcloud.app` auto, domaine personnalisé, HTTPS Let's Encrypt | Haute |
| F7 | Variables | Variables d'environnement chiffrées (AES-256), masquées à l'affichage | Haute |
| F8 | Bases de données | PostgreSQL / MySQL / Redis à la demande, sauvegardes planifiées | Moyenne |
| F9 | Mobile | Build APK Flutter, page de téléchargement + QR, versions, canal stable/bêta | Haute |
| F10 | Monitoring | CPU, RAM, réseau par conteneur, état, redémarrage, alertes | Moyenne |
| F11 | Quotas | Limites CPU/RAM/stockage par plan (Gratuit, Pro) | Moyenne |
| F12 | Admin | Gestion utilisateurs, serveurs, journal d'audit | Moyenne |
| F13 | Notifications | Toast à chaque action CRUD, e-mail sur échec de déploiement | Haute |

## 5. Exigences non fonctionnelles

- Sécurité : validation de toutes les entrées, requêtes préparées, échappement des sorties, CSP, CORS strict, limitation de débit, conteneurs sans privilèges, utilisateur non root, réseau Docker isolé par projet.
- Performance : démarrage d'un déploiement en moins de 10 s après le push ; console fluide en moins de 2 s.
- Disponibilité : redémarrage automatique des conteneurs ; déploiement sans interruption (démarrage du nouveau conteneur avant arrêt de l'ancien).
- Interface : moderne, responsive, Material Icons Outlined, sans emoji, tableaux Angular Material animés.
- Code : commenté, conforme à la documentation officielle de chaque technologie.

## 6. Stack technique retenue

| Couche | Choix | Justification |
|---|---|---|
| Console | Angular 18 + Angular Material (MatTable) | Maîtrisé, tableaux dynamiques sans licence |
| API | Laravel 11 (PHP 8.3), Sanctum/JWT | Maîtrisé, validation et requêtes préparées natives |
| File de tâches | Redis + Laravel Horizon | Builds asynchrones, reprises |
| Base de données | PostgreSQL 16 | Fiabilité, JSONB pour la configuration |
| Moteur de conteneurs | Docker Engine (API via socket, proxy restreint) | Standard du marché |
| Reverse proxy | Traefik v3 | Découverte automatique par labels Docker, Let's Encrypt intégré |
| Build | Nixpacks + Dockerfile ; image Flutter pour les APK | Détection automatique du langage |
| Registre | Registry Docker privé (registry:2) | Rollback rapide |
| Temps réel | SSE pour les journaux, WebSocket (Reverb) pour l'état | Journaux de build en direct |
| Monitoring | cAdvisor + Prometheus + Grafana | Métriques par conteneur |
| Stockage artefacts | MinIO (compatible S3) | APK, sauvegardes |
| CI/CD de NtemCloud | GitHub Actions | Voir section 9 |
| Hébergement | VPS Ubuntu 22.04, 4 Go RAM minimum (Contabo, Hetzner ou OVH) | Docker complet |

## 7. Architecture

```
GitHub ── webhook push ──► API Laravel ──► Redis (file)
                               │                │
                               ▼                ▼
                         PostgreSQL        Worker de build
                               │          (Nixpacks / Docker / Flutter)
                               ▼                │
                        Console Angular         ▼
                                         Registry privé
                                                │
                                                ▼
                        Docker Engine ◄── Orchestrateur de déploiement
                              │
                        Traefik (HTTPS, routage par labels)
                              │
                     projet-a.ntemcloud.app  projet-b.ntemcloud.app
```

Flux de déploiement :
1. Push sur la branche liée ; GitHub appelle `/api/webhooks/github` (signature HMAC SHA-256 vérifiée).
2. L'API crée un `deployment` (statut `queued`) et l'envoie dans Redis.
3. Le worker clone le dépôt, construit l'image, la pousse au registre, diffuse les journaux en SSE.
4. L'orchestrateur démarre le nouveau conteneur avec les labels Traefik, vérifie `/health`, bascule, arrête l'ancien.
5. En cas d'échec : l'ancien conteneur reste actif, statut `failed`, notification.

## 8. Modèle de données (principal)

- `users(id, name, email, password_hash, role, plan_id, totp_secret)`
- `plans(id, name, max_projects, cpu, ram_mb, storage_mb)`
- `projects(id, user_id, name, slug, type, repo_url, branch, build_cmd, port)`
- `deployments(id, project_id, commit_sha, status, image_tag, started_at, finished_at, logs_path)`
- `domains(id, project_id, host, is_primary, tls_status)`
- `env_vars(id, project_id, key, value_encrypted)`
- `databases(id, project_id, engine, version, credentials_encrypted)`
- `mobile_releases(id, project_id, version, channel, apk_path, checksum, created_at)`
- `audit_logs(id, user_id, action, target, ip, created_at)`

## 9. CI/CD de NtemCloud lui-même

Dépôt `stevetelecom/ntemcloud`. GitHub Actions :
- `ci.yml` : à chaque push, tests Laravel (PHPUnit), build Angular, analyse statique.
- `deploy.yml` : sur `main`, connexion SSH au VPS (secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`), `git pull`, `docker compose up -d --build`. Chaque push sur `main` met donc à jour la production.

Pour BoussoleFret IA (Vercel) : pipeline séparé, hors de ce projet.

## 10. Sécurité (checklist)

- Filtrage et validation (FormRequest Laravel, validators Angular), requêtes préparées uniquement.
- Sorties échappées côté Angular (pas de `innerHTML` non assaini) ; en-têtes CSP, HSTS, X-Frame-Options.
- Secrets : variables chiffrées, jamais journalisées ; masquage dans les logs de build.
- Docker : pas de montage du socket dans les conteneurs clients ; limites CPU/RAM ; `no-new-privileges`.
- Webhooks : signature HMAC vérifiée ; limitation de débit sur l'authentification.

## 11. Dépôts GitHub à parcourir (par l'agent ou en lecture)

coollabsio/coolify (modèle de déploiement par SSH), Dokploy/dokploy (intégration Traefik et Swarm), caprover/caprover (gestion Nginx/certificats), dokku/dokku (flux git push), railwayapp/nixpacks (détection de build), traefik/traefik (labels Docker).

## 12. Plan de réalisation (4 jours)

| Jour | Livrable |
|---|---|
| J1 (04/12 soir) | Cahier des charges, maquette, dépôt, squelette API + console |
| J2 (05/12) | Auth, projets CRUD, intégration GitHub (examen le matin : avancer l'après-midi) |
| J3 (06-07/12) | Webhook, build, déploiement Traefik, journaux, domaines, mobile APK |
| J4 (08/12 matin) | Tests, démo en ligne, rapport, remise avant 12h00 |

## 13. Critères d'acceptation

- Un push sur un dépôt de démonstration met en ligne l'application en HTTPS sans intervention.
- Une application Flutter est construite et téléchargeable via QR code.
- Chaque action CRUD produit un toast ; les mots de passe ont l'icône œil.
- Aucune injection SQL/XSS sur les tests de base.
