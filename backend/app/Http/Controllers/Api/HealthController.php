<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Throwable;

/**
 * Contrôleur de santé de l'API.
 *
 * Il est utilisé par Docker (healthcheck), Traefik et la console Angular.
 * Aucune donnée sensible n'est exposée : uniquement l'état des dépendances.
 */
final class HealthController
{
    /**
     * Retourne l'état de l'application et de ses dépendances critiques.
     */
    public function __invoke(): JsonResponse
    {
        $database = $this->check(fn () => DB::select('select 1'));
        $redis = $this->check(fn () => Redis::connection()->ping());

        $healthy = $database === 'ok' && $redis === 'ok';

        return response()->json([
            'status' => $healthy ? 'ok' : 'degraded',
            'service' => config('app.name'),
            'environment' => app()->environment(),
            'version' => 'v1',
            'checks' => [
                'database' => $database,
                'redis' => $redis,
            ],
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503, [], JSON_UNESCAPED_SLASHES);
    }

    /**
     * Exécute une vérification sans jamais révéler l'erreur technique.
     */
    private function check(callable $probe): string
    {
        try {
            $probe();

            return 'ok';
        } catch (Throwable) {
            return 'down';
        }
    }
}
