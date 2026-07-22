<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BASAN — Plateforme de gestion des contrats juridiques</title>
    <link rel="stylesheet" href="<?= base_url('assets/css/app.css') ?>">
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='%231f3864'/><text x='16' y='22' font-size='16' font-family='Georgia' fill='white' text-anchor='middle'>B</text></svg>">
</head>
<body>
    <!-- Écran d'authentification -->
    <div id="auth-screen" class="auth-screen hidden">
        <div class="auth-card">
            <div class="auth-brand">
                <div class="brand-mark">B</div>
                <h1>Groupe BASAN</h1>
                <p>Plateforme de gestion des contrats juridiques</p>
            </div>
            <div id="auth-content"></div>
        </div>
    </div>

    <!-- Application -->
    <div id="app-shell" class="app-shell hidden">
        <aside class="sidebar" id="sidebar">
            <div class="sidebar-brand">
                <div class="brand-mark">B</div>
                <div>
                    <strong>BASAN</strong>
                    <small>Contrats juridiques</small>
                </div>
            </div>
            <nav id="main-nav" class="main-nav"></nav>
            <div class="sidebar-footer" id="sidebar-user"></div>
        </aside>

        <div class="main-area">
            <header class="topbar">
                <button class="btn-icon" id="burger" title="Menu">&#9776;</button>
                <div class="topbar-title" id="page-title">Tableau de bord</div>
                <div class="topbar-actions">
                    <button class="btn-icon bell" id="btn-notifications" title="Notifications">
                        &#128276;<span id="notif-badge" class="badge-dot hidden"></span>
                    </button>
                    <button class="btn btn-ghost" id="btn-logout">Déconnexion</button>
                </div>
            </header>
            <main id="view" class="view"></main>
        </div>
    </div>

    <!-- Conteneurs globaux -->
    <div id="modal-root"></div>
    <div id="toast-root" class="toast-root"></div>

    <script src="<?= base_url('assets/js/api.js') ?>"></script>
    <script src="<?= base_url('assets/js/ui.js') ?>"></script>
    <script src="<?= base_url('assets/js/views-auth.js') ?>"></script>
    <script src="<?= base_url('assets/js/views-contracts.js') ?>"></script>
    <script src="<?= base_url('assets/js/views-library.js') ?>"></script>
    <script src="<?= base_url('assets/js/views-admin.js') ?>"></script>
    <script src="<?= base_url('assets/js/app.js') ?>"></script>
</body>
</html>
