/* ============================================================
   Application — routeur par hash + navigation (JS vanilla)
   ============================================================ */
'use strict';

const App = {
    routes: [
        { path: /^#\/login$/,          title: 'Connexion',                 auth: false, render: () => AuthViews.renderLogin('login') },
        { path: /^#\/dashboard$/,      title: 'Tableau de bord',           render: (v) => AuthViews.renderDashboard(v) },
        { path: /^#\/contracts$/,      title: 'Contrats',                  render: (v) => ContractViews.renderList(v) },
        { path: /^#\/contracts\/new$/, title: 'Créer un contrat',          render: (v) => ContractViews.renderCreate(v) },
        { path: /^#\/contracts\/(\d+)$/, title: 'Détail du contrat',       render: (v, m) => ContractViews.renderDetail(v, m[1]) },
        { path: /^#\/validations$/,    title: 'Validations',               roles: ['n1', 'juridique', 'admin'], render: (v) => ContractViews.renderValidations(v) },
        { path: /^#\/library$/,        title: 'Bibliothèque',              render: (v) => LibraryViews.renderLibrary(v) },
        { path: /^#\/calendar$/,       title: 'Calendrier des échéances',  render: (v) => LibraryViews.renderCalendar(v) },
        { path: /^#\/notifications$/,  title: 'Notifications',             render: (v) => AuthViews.renderNotifications(v) },
        { path: /^#\/data$/,           title: 'Import / Export',           roles: ['juridique', 'admin'], render: (v) => AdminViews.renderDataTools(v) },
        { path: /^#\/admin\/users$/,   title: 'Gestion des utilisateurs',  roles: ['admin'], render: (v) => AdminViews.renderUsers(v) },
        { path: /^#\/admin\/workflows$/, title: 'Workflows de validation', roles: ['admin'], render: (v) => AdminViews.renderWorkflows(v) },
        { path: /^#\/admin\/alerts$/,  title: 'Alertes automatiques',      roles: ['admin'], render: (v) => AdminViews.renderAlertSettings(v) },
        { path: /^#\/admin\/audit$/,   title: 'Logs & audits',             roles: ['admin'], render: (v) => AdminViews.renderAudit(v) },
    ],

    navItems() {
        const role = Api.user.role;
        const items = [
            { hash: '#/dashboard', label: 'Tableau de bord', ico: '📊' },
            { hash: '#/contracts', label: role === 'client' ? 'Mes contrats' : 'Contrats', ico: '📁' },
            { hash: '#/contracts/new', label: 'Créer un contrat', ico: '✍️' },
        ];
        if (['n1', 'juridique', 'admin'].includes(role)) {
            items.push({ hash: '#/validations', label: 'Validations', ico: '✅' });
        }
        items.push(
            { hash: '#/library', label: 'Bibliothèque', ico: '📚' },
            { hash: '#/calendar', label: 'Échéances', ico: '📅' },
            { hash: '#/notifications', label: 'Notifications', ico: '🔔' },
        );
        if (['juridique', 'admin'].includes(role)) {
            items.push({ hash: '#/data', label: 'Import / Export', ico: '🔁' });
        }
        if (role === 'admin') {
            items.push(
                { section: 'Administration' },
                { hash: '#/admin/users', label: 'Utilisateurs', ico: '👥' },
                { hash: '#/admin/workflows', label: 'Workflows', ico: '🔀' },
                { hash: '#/admin/alerts', label: 'Alertes', ico: '⏰' },
                { hash: '#/admin/audit', label: 'Logs & audits', ico: '🛡️' },
            );
        }
        return items;
    },

    init() {
        window.addEventListener('hashchange', () => this.route());

        document.getElementById('btn-logout').onclick = () => {
            Api.clearSession();
            location.hash = '#/login';
            this.route();
        };
        document.getElementById('btn-notifications').onclick = () => { location.hash = '#/notifications'; };
        document.getElementById('burger').onclick = () => {
            document.getElementById('sidebar').classList.toggle('open');
        };
        document.getElementById('main-nav').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('open');
        });

        if (Api.isLogged()) this.enter();
        else { location.hash = '#/login'; this.route(); }
    },

    /** Entrée dans l'application après authentification. */
    enter() {
        this.buildNav();
        const user = Api.user;
        document.getElementById('sidebar-user').innerHTML =
            '<div>' + esc(user.first_name + ' ' + user.last_name) + '</div>' +
            '<div class="role-tag">' + esc(ROLE_LABELS[user.role] || user.role) + '</div>';
        if (!location.hash || location.hash === '#/login') location.hash = '#/dashboard';
        this.route();
        this.refreshNotifBadge();
        if (!this.notifTimer) this.notifTimer = setInterval(() => this.refreshNotifBadge(), 60000);
    },

    buildNav() {
        document.getElementById('main-nav').innerHTML = this.navItems().map((item) =>
            item.section
                ? '<div class="nav-section">' + esc(item.section) + '</div>'
                : '<a href="' + item.hash + '" data-nav="' + item.hash + '"><span class="ico">' + item.ico + '</span>' + esc(item.label) + '</a>'
        ).join('');
    },

    route() {
        const hash = location.hash || '#/dashboard';
        const authScreen = document.getElementById('auth-screen');
        const shell = document.getElementById('app-shell');

        const match = this.routes.find((r) => r.path.test(hash));
        const route = match || this.routes[1]; // défaut : tableau de bord

        if (route.auth === false) {
            authScreen.classList.remove('hidden');
            shell.classList.add('hidden');
            AuthViews.renderLogin('login');
            return;
        }

        if (!Api.isLogged()) {
            location.hash = '#/login';
            return;
        }

        if (route.roles && !route.roles.includes(Api.user.role)) {
            toast('Accès réservé au profil : ' + route.roles.map((r) => ROLE_LABELS[r]).join(', '), 'error');
            location.hash = '#/dashboard';
            return;
        }

        authScreen.classList.add('hidden');
        shell.classList.remove('hidden');

        document.getElementById('page-title').textContent = route.title;
        document.querySelectorAll('#main-nav a').forEach((a) => {
            a.classList.toggle('active', hash === a.dataset.nav ||
                (a.dataset.nav === '#/contracts' && /^#\/contracts\/\d+$/.test(hash)));
        });

        const view = document.getElementById('view');
        view.innerHTML = '';
        const m = hash.match(route.path);
        route.render(view, m);
    },

    async refreshNotifBadge() {
        if (!Api.isLogged()) return;
        try {
            const res = await Api.get('/notifications?unread=1&per_page=1');
            const count = res.data.pagination ? res.data.pagination.total : 0;
            const badge = document.getElementById('notif-badge');
            badge.textContent = count > 99 ? '99+' : count;
            badge.classList.toggle('hidden', count === 0);
        } catch (e) { /* silencieux */ }
    },
};

document.addEventListener('DOMContentLoaded', () => App.init());
