<?php

/*
|--------------------------------------------------------------------------
| Configuration CORS
|--------------------------------------------------------------------------
| La console Angular (app.ntemcloud.app) appelle l'API (api.ntemcloud.app).
| Seules les origines explicitement autorisées peuvent effectuer des appels
| avec identifiants. Les origines sont séparées par des virgules dans .env.
*/

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:4200'))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'X-Requested-With', 'X-XSRF-TOKEN'],

    'exposed_headers' => [],

    'max_age' => 3600,

    'supports_credentials' => true,
];
