<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Verifie que l'endpoint de sante expose un contrat stable pour Docker,
 * Traefik et la console Angular.
 */
final class HealthTest extends TestCase
{
    public function test_health_endpoint_returns_a_structured_report(): void
    {
        $response = $this->getJson('/api/health');

        // Redis peut ne pas tourner sur le poste : l'API renvoie alors 503
        // tout en conservant la meme structure de reponse.
        $response->assertStatus(in_array($response->status(), [200, 503], true) ? $response->status() : 500);

        $response->assertJsonStructure([
            'status',
            'service',
            'environment',
            'version',
            'checks' => ['database', 'redis'],
            'timestamp',
        ]);

        $this->assertContains($response->json('status'), ['ok', 'degraded']);
        $this->assertSame('ok', $response->json('checks.database'));
    }
}
