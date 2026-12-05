<?php

use App\Http\Controllers\Api\HealthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Routes de l'API NtemCloud
|--------------------------------------------------------------------------
| Toutes les routes sont préfixées par /api (configuré dans bootstrap/app.php).
| Le contrôleur de santé permet à Docker, Traefik et au frontend Angular de
| vérifier que l'API répond correctement.
*/

Route::get('/health', HealthController::class)
    ->middleware('throttle:60,1')
    ->name('api.health');
