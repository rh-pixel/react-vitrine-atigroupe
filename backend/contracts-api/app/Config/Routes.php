<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 */
$routes->get('/', 'Portal::index');

/*
 * --------------------------------------------------------------------
 * API v1 — Plateforme de gestion des contrats juridiques BASAN
 * --------------------------------------------------------------------
 * Profils : client (simple utilisateur), n1 (supérieur hiérarchique),
 *           juridique (équipe juridique), admin (administrateur)
 */
$routes->group('api/v1', ['namespace' => 'App\Controllers\Api'], static function (RouteCollection $routes): void {
    // ---- Public : authentification ----
    $routes->post('auth/register', 'AuthController::register');
    $routes->post('auth/login', 'AuthController::login');
    $routes->post('auth/refresh', 'AuthController::refresh');

    // ---- Routes authentifiées (JWT) ----
    $routes->group('', ['filter' => 'jwtAuth'], static function (RouteCollection $routes): void {
        // Profil courant
        $routes->get('auth/me', 'AuthController::me');
        $routes->put('auth/password', 'AuthController::changePassword');

        // Tableau de bord (contenu adapté au rôle)
        $routes->get('dashboard', 'DashboardController::index');
        $routes->get('dashboard/analytics', 'DashboardController::analytics', ['filter' => 'role:admin,juridique']);

        // Contrats — cycle de vie
        $routes->get('contracts', 'ContractController::index');
        $routes->post('contracts', 'ContractController::create');
        $routes->get('contracts/deadlines', 'ContractController::deadlines');
        $routes->get('contracts/(:num)', 'ContractController::show/$1');
        $routes->put('contracts/(:num)', 'ContractController::update/$1');
        $routes->delete('contracts/(:num)', 'ContractController::delete/$1', ['filter' => 'role:admin,juridique']);
        $routes->post('contracts/(:num)/submit', 'ContractController::submit/$1');
        $routes->post('contracts/(:num)/close', 'ContractController::close/$1', ['filter' => 'role:admin,juridique']);
        $routes->post('contracts/(:num)/archive', 'ContractController::archive/$1', ['filter' => 'role:admin,juridique']);
        $routes->post('contracts/(:num)/upload', 'ContractController::upload/$1');
        $routes->get('contracts/(:num)/download', 'ContractController::download/$1');
        $routes->get('contracts/(:num)/history', 'ContractController::history/$1');

        // Versions de contrats
        $routes->get('contracts/(:num)/versions', 'ContractVersionController::index/$1');
        $routes->post('contracts/(:num)/versions', 'ContractVersionController::create/$1');
        $routes->get('contracts/(:num)/versions/compare', 'ContractVersionController::compare/$1');

        // Validation (workflow)
        $routes->get('validations/pending', 'ValidationController::pending');
        $routes->get('validations/team', 'ValidationController::team', ['filter' => 'role:n1,admin']);
        $routes->post('contracts/(:num)/validations/approve', 'ValidationController::approve/$1');
        $routes->post('contracts/(:num)/validations/reject', 'ValidationController::reject/$1');
        $routes->post('contracts/(:num)/validations/request-changes', 'ValidationController::requestChanges/$1');

        // Bibliothèque : modèles et clauses — gestion réservée juridique/admin
        $routes->get('templates', 'TemplateController::index');
        $routes->get('templates/(:num)', 'TemplateController::show/$1');
        $routes->group('', ['filter' => 'role:juridique,admin'], static function (RouteCollection $routes): void {
            $routes->post('templates', 'TemplateController::create');
            $routes->put('templates/(:num)', 'TemplateController::update/$1');
            $routes->delete('templates/(:num)', 'TemplateController::delete/$1');
            $routes->post('templates/(:num)/archive', 'TemplateController::archive/$1');
        });
        $routes->get('clauses', 'ClauseController::index');
        $routes->get('clauses/(:num)', 'ClauseController::show/$1');
        $routes->group('', ['filter' => 'role:juridique,admin'], static function (RouteCollection $routes): void {
            $routes->post('clauses', 'ClauseController::create');
            $routes->put('clauses/(:num)', 'ClauseController::update/$1');
            $routes->delete('clauses/(:num)', 'ClauseController::delete/$1');
        });

        // Référentiels
        $routes->get('contract-types', 'ReferenceController::contractTypes');
        $routes->get('entities', 'ReferenceController::entities');

        // Échéances et alertes
        $routes->get('alerts/calendar', 'AlertController::calendar');
        $routes->get('alerts/upcoming', 'AlertController::upcoming');
        $routes->group('', ['filter' => 'role:admin,juridique'], static function (RouteCollection $routes): void {
            $routes->get('alerts/settings', 'AlertController::settings');
            $routes->put('alerts/settings', 'AlertController::updateSettings');
        });

        // Notifications in-app
        $routes->get('notifications', 'NotificationController::index');
        $routes->post('notifications/(:num)/read', 'NotificationController::markRead/$1');
        $routes->post('notifications/read-all', 'NotificationController::markAllRead');

        // Traitement de données — délégué au microservice FastAPI
        $routes->group('data', static function (RouteCollection $routes): void {
            $routes->post('imports', 'DataController::import', ['filter' => 'role:admin,juridique']);
            $routes->get('imports', 'DataController::importJobs', ['filter' => 'role:admin,juridique']);
            $routes->get('imports/(:num)', 'DataController::importJob/$1', ['filter' => 'role:admin,juridique']);
            $routes->post('exports', 'DataController::export');
            $routes->post('extract', 'DataController::extract', ['filter' => 'role:admin,juridique']);
        });

        // ---- Administration ----
        $routes->group('admin', ['filter' => 'role:admin'], static function (RouteCollection $routes): void {
            $routes->get('users', 'UserController::index');
            $routes->post('users', 'UserController::create');
            $routes->get('users/pending', 'UserController::pending');
            $routes->get('users/(:num)', 'UserController::show/$1');
            $routes->put('users/(:num)', 'UserController::update/$1');
            $routes->post('users/(:num)/activate', 'UserController::activate/$1');
            $routes->post('users/(:num)/deactivate', 'UserController::deactivate/$1');

            $routes->get('workflows', 'WorkflowController::index');
            $routes->post('workflows', 'WorkflowController::create');
            $routes->get('workflows/(:num)', 'WorkflowController::show/$1');
            $routes->put('workflows/(:num)', 'WorkflowController::update/$1');
            $routes->delete('workflows/(:num)', 'WorkflowController::delete/$1');

            $routes->get('audit-logs', 'AuditLogController::index');
        });
    });
});
