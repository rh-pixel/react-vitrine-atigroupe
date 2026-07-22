/* ============================================================
   Vues : authentification + tableau de bord + notifications
   ============================================================ */
'use strict';

const AuthViews = {
    renderLogin(mode) {
        const box = document.getElementById('auth-content');
        const isRegister = mode === 'register';

        box.innerHTML =
            '<div class="auth-tabs">' +
            '  <button id="tab-login" class="' + (!isRegister ? 'active' : '') + '">Connexion</button>' +
            '  <button id="tab-register" class="' + (isRegister ? 'active' : '') + '">Inscription</button>' +
            '</div>' +
            (isRegister ? this.registerForm() : this.loginForm());

        box.querySelector('#tab-login').onclick = () => this.renderLogin('login');
        box.querySelector('#tab-register').onclick = () => this.renderLogin('register');

        const form = box.querySelector('form');
        form.onsubmit = async (e) => {
            e.preventDefault();
            const btn = form.querySelector('button[type=submit]');
            btn.disabled = true;
            try {
                const data = formData(form);
                if (isRegister) {
                    await Api.post('/auth/register', data);
                    toast('Compte créé. Il sera actif après validation par un administrateur.', 'success');
                    this.renderLogin('login');
                } else {
                    const res = await Api.post('/auth/login', data);
                    Api.setSession(res.data);
                    App.enter();
                }
            } catch (err) {
                toastError(err);
            } finally {
                btn.disabled = false;
            }
        };
    },

    loginForm() {
        return '<form>' +
            '<div class="field"><label>Adresse email</label><input type="email" name="email" required autocomplete="username"></div>' +
            '<div class="field"><label>Mot de passe</label><input type="password" name="password" required autocomplete="current-password"></div>' +
            '<button type="submit" class="btn" style="width:100%">Se connecter</button>' +
            '</form>';
    },

    registerForm() {
        return '<form>' +
            '<div class="form-grid">' +
            '<div class="field"><label>Prénom</label><input name="first_name" required></div>' +
            '<div class="field"><label>Nom</label><input name="last_name" required></div>' +
            '</div>' +
            '<div class="field"><label>Adresse email</label><input type="email" name="email" required></div>' +
            '<div class="field"><label>Mot de passe (8 caractères min.)</label><input type="password" name="password" minlength="8" required></div>' +
            '<div class="field"><label>Fonction (optionnel)</label><input name="job_title"></div>' +
            '<button type="submit" class="btn" style="width:100%">Créer mon compte</button>' +
            '<p class="muted" style="margin-top:10px">⚠️ L\'accès à la plateforme nécessite une validation préalable par un administrateur.</p>' +
            '</form>';
    },

    // ---------------- Tableau de bord ----------------

    async renderDashboard(view) {
        view.innerHTML = spinner();
        const role = Api.user.role;

        try {
            const res = await Api.get('/dashboard');
            const d = res.data;
            const by = d.by_status || {};
            const totalActifs = (by.validated || 0) + (by.active || 0);

            let tiles =
                this.tile(Object.values(by).reduce((a, b) => a + b, 0), role === 'client' ? 'Mes contrats' : 'Contrats', '') +
                this.tile(totalActifs, 'Validés / en vigueur', 't-success') +
                this.tile((by.pending_validation || 0), 'En attente de validation', 't-warning') +
                this.tile(d.deadlines_30_days || 0, 'Échéances sous 30 jours', 't-danger');

            if (role === 'juridique' || role === 'admin') {
                tiles += this.tile(d.incoming_requests || 0, 'Demandes entrantes', '') +
                         this.tile(d.in_review || 0, 'En rédaction / analyse', '');
            }
            if (role === 'admin' && d.users) {
                tiles += this.tile(d.users.active, 'Utilisateurs actifs', 't-success') +
                         this.tile(d.users.pending, 'Comptes à valider', 't-warning');
            }

            let html = '<div class="stat-grid">' + tiles + '</div>';

            html += '<div class="card"><div class="card-head"><h2>Répartition par statut</h2></div>';
            const keys = Object.keys(by);
            html += keys.length === 0
                ? emptyState('Aucun contrat pour le moment.')
                : '<div class="actions-row">' + keys.map((k) => statusBadge(k) + ' <strong style="margin-right:14px">' + by[k] + '</strong>').join('') + '</div>';
            html += '</div>';

            html += '<div class="card"><div class="card-head"><h2>Échéances proches</h2>' +
                '<a class="btn btn-secondary btn-sm" href="#/calendar">Voir le calendrier</a></div><div id="dash-deadlines">' + spinner() + '</div></div>';

            if (role === 'admin' || role === 'juridique') {
                html += '<div class="card"><div class="card-head"><h2>Statistiques analytiques</h2></div><div id="dash-analytics">' + spinner() + '</div></div>';
            }

            view.innerHTML = html;
            this.loadDeadlines();
            if (role === 'admin' || role === 'juridique') this.loadAnalytics();
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    tile(value, label, cls) {
        return '<div class="stat-tile ' + cls + '"><div class="stat-value">' + esc(value) + '</div>' +
            '<div class="stat-label">' + esc(label) + '</div></div>';
    },

    async loadDeadlines() {
        const box = document.getElementById('dash-deadlines');
        if (!box) return;
        try {
            const res = await Api.get('/alerts/upcoming');
            const items = res.data || [];
            if (items.length === 0) { box.innerHTML = emptyState('Aucune échéance dans les prochains jours.', '✅'); return; }
            box.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
                '<th>Référence</th><th>Titre</th><th>Échéance</th><th>Jours restants</th><th>Alerte</th></tr></thead><tbody>' +
                items.slice(0, 8).map((it) =>
                    '<tr class="clickable" onclick="location.hash=\'#/contracts/' + it.contract.id + '\'">' +
                    '<td>' + esc(it.contract.reference) + '</td><td>' + esc(it.contract.title) + '</td>' +
                    '<td>' + fmtDate(it.contract.end_date) + '</td><td><strong>' + it.days_left + ' j</strong></td>' +
                    '<td>' + (it.level ? '<span class="status st-pending_validation">J-' + it.level + '</span>' : '—') + '</td></tr>'
                ).join('') + '</tbody></table></div>';
        } catch (err) { box.innerHTML = emptyState(err.message, '⚠️'); }
    },

    async loadAnalytics() {
        const box = document.getElementById('dash-analytics');
        if (!box) return;
        try {
            const res = await Api.get('/dashboard/analytics');
            const d = res.data;
            let html = '<div class="form-grid">';
            html += '<div><h3 style="font-size:14px">Par type de contrat</h3>' + this.barList(d.by_contract_type, 'contract_type') + '</div>';
            html += '<div><h3 style="font-size:14px">Par entité</h3>' + this.barList(d.by_entity, 'entity') + '</div>';
            html += '</div><p class="muted">Taux de validation : <strong>' +
                (d.validation_rate === null ? '—' : d.validation_rate + ' %') +
                '</strong> &nbsp;|&nbsp; Délai moyen de validation : <strong>' +
                (d.avg_validation_days === null ? '—' : d.avg_validation_days + ' jour(s)') + '</strong></p>';
            box.innerHTML = html;
        } catch (err) { box.innerHTML = emptyState(err.message, '⚠️'); }
    },

    barList(rows, key) {
        rows = rows || [];
        if (rows.length === 0) return '<p class="muted">Aucune donnée.</p>';
        const max = Math.max.apply(null, rows.map((r) => Number(r.total)));
        return rows.map((r) =>
            '<div style="margin-bottom:7px"><div style="display:flex;justify-content:space-between;font-size:13px">' +
            '<span>' + esc(r[key] || 'Non renseigné') + '</span><strong>' + r.total + '</strong></div>' +
            '<div style="background:var(--border);border-radius:4px;height:8px">' +
            '<div style="width:' + Math.round((Number(r.total) / max) * 100) + '%;background:var(--primary-light);height:8px;border-radius:4px"></div>' +
            '</div></div>'
        ).join('');
    },

    // ---------------- Notifications ----------------

    async renderNotifications(view) {
        view.innerHTML = spinner();
        try {
            const res = await Api.get('/notifications?per_page=50');
            const items = res.data.items || [];
            let html = '<div class="card"><div class="card-head"><h2>Centre de notifications</h2>' +
                '<button class="btn btn-secondary btn-sm" id="read-all">Tout marquer comme lu</button></div>';
            html += items.length === 0
                ? emptyState('Aucune notification.', '🔔')
                : items.map((n) =>
                    '<div class="notif-item ' + (n.is_read === true || n.is_read === 't' || n.is_read === '1' ? '' : 'unread') + '" data-id="' + n.id + '">' +
                    '<div class="n-dot"></div><div style="flex:1">' +
                    '<strong>' + esc(n.title) + '</strong><br>' + esc(n.message) +
                    '<br><small>' + fmtDateTime(n.created_at) + '</small></div>' +
                    (n.contract_id ? '<a class="btn btn-secondary btn-sm" href="#/contracts/' + n.contract_id + '">Voir</a>' : '') +
                    '</div>'
                ).join('');
            html += '</div>';
            view.innerHTML = html;

            view.querySelector('#read-all').onclick = async () => {
                await Api.post('/notifications/read-all');
                App.refreshNotifBadge();
                this.renderNotifications(view);
            };
            view.querySelectorAll('.notif-item.unread').forEach((el) => {
                el.addEventListener('click', async () => {
                    try {
                        await Api.post('/notifications/' + el.dataset.id + '/read');
                        el.classList.remove('unread');
                        App.refreshNotifBadge();
                    } catch (e) { /* silencieux */ }
                });
            });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },
};
