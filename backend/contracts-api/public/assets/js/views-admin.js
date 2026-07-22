/* ============================================================
   Vues : administration (utilisateurs, workflows, alertes,
   import/export massifs, journal d'audit)
   ============================================================ */
'use strict';

const AdminViews = {
    // ---------------- Utilisateurs ----------------

    async renderUsers(view, page) {
        view.innerHTML = spinner();
        try {
            await ContractViews.loadRefs();
            const [pendingRes, usersRes] = await Promise.all([
                Api.get('/admin/users/pending'),
                Api.get('/admin/users?page=' + (page || 1) + '&per_page=15'),
            ]);
            const pending = pendingRes.data || [];
            const users = usersRes.data.items || [];
            this.allUsers = users;

            let html = '';

            if (pending.length) {
                html += '<div class="card"><div class="card-head"><h2>Comptes en attente de validation (' + pending.length + ')</h2></div>' +
                    '<div class="table-wrap"><table class="data"><thead><tr><th>Nom</th><th>Email</th><th>Inscrit le</th><th></th></tr></thead><tbody>' +
                    pending.map((u) => '<tr><td>' + esc(u.first_name + ' ' + u.last_name) + '</td>' +
                        '<td>' + esc(u.email) + '</td><td>' + fmtDate(u.created_at) + '</td>' +
                        '<td><button class="btn btn-success btn-sm" data-activate="' + u.id + '">Valider le compte</button></td></tr>').join('') +
                    '</tbody></table></div></div>';
            }

            html += '<div class="card"><div class="card-head"><h2>Utilisateurs</h2>' +
                '<button class="btn btn-sm" id="btn-new-user">+ Créer un compte</button></div>' +
                '<div class="table-wrap"><table class="data"><thead><tr>' +
                '<th>Nom</th><th>Email</th><th>Profil</th><th>Statut</th><th>Dernière connexion</th><th></th></tr></thead><tbody>' +
                users.map((u) => '<tr><td>' + esc(u.first_name + ' ' + u.last_name) + '</td><td>' + esc(u.email) + '</td>' +
                    '<td><span class="tag">' + esc(ROLE_LABELS[u.role] || u.role) + '</span></td>' +
                    '<td>' + statusBadge(u.status) + '</td><td>' + fmtDateTime(u.last_login_at) + '</td>' +
                    '<td class="actions-row"><button class="btn btn-secondary btn-sm" data-edit="' + u.id + '">Modifier</button>' +
                    (u.status === 'active' && String(u.id) !== String(Api.user.id)
                        ? '<button class="btn btn-danger btn-sm" data-deact="' + u.id + '">Désactiver</button>' : '') +
                    (u.status === 'disabled' ? '<button class="btn btn-success btn-sm" data-activate="' + u.id + '">Réactiver</button>' : '') +
                    '</td></tr>').join('') +
                '</tbody></table></div>' + paginationBar(usersRes.data.pagination) + '</div>';

            view.innerHTML = html;
            const reload = () => this.renderUsers(view, page);

            view.querySelector('#btn-new-user').onclick = () => this.userModal(null, reload);
            view.querySelectorAll('[data-activate]').forEach((b) => {
                const u = pending.concat(users).find((x) => String(x.id) === b.dataset.activate);
                b.onclick = () => this.activateModal(u, reload);
            });
            view.querySelectorAll('[data-edit]').forEach((b) => {
                const u = users.find((x) => String(x.id) === b.dataset.edit);
                b.onclick = () => this.userModal(u, reload);
            });
            view.querySelectorAll('[data-deact]').forEach((b) => {
                b.onclick = () => confirmDialog('Désactiver ce compte ? L\'utilisateur ne pourra plus se connecter.', async () => {
                    try { await Api.post('/admin/users/' + b.dataset.deact + '/deactivate'); toast('Compte désactivé.', 'success'); reload(); }
                    catch (err) { toastError(err); }
                }, true);
            });
            view.querySelectorAll('[data-page]').forEach((b) => { b.onclick = () => this.renderUsers(view, Number(b.dataset.page)); });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    managerOptions(selected) {
        const managers = (this.allUsers || []).filter((u) => ['n1', 'admin', 'juridique'].includes(u.role));
        return selectOptions(
            managers.map((m) => ({ id: m.id, name: m.first_name + ' ' + m.last_name + ' (' + (ROLE_LABELS[m.role] || m.role) + ')' })),
            'id', 'name', selected, 'Aucun'
        );
    },

    roleOptions(selected) {
        return Object.keys(ROLE_LABELS).map((r) =>
            '<option value="' + r + '"' + (selected === r ? ' selected' : '') + '>' + ROLE_LABELS[r] + '</option>').join('');
    },

    activateModal(user, onDone) {
        const modal = openModal({
            title: 'Valider le compte de ' + user.first_name + ' ' + user.last_name,
            body:
                '<div class="field"><label>Profil attribué</label><select id="ac-role">' + this.roleOptions(user.role) + '</select></div>' +
                '<div class="field"><label>Supérieur hiérarchique (N+1)</label><select id="ac-manager">' + this.managerOptions(user.manager_id) + '</select></div>' +
                '<div class="field"><label>Entité</label><select id="ac-entity">' +
                selectOptions(ContractViews.refs.entities, 'id', 'name', user.entity_id, 'Aucune') + '</select></div>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn btn-success" id="ac-go">Activer le compte</button>',
        });
        modal.querySelector('#ac-go').onclick = async () => {
            try {
                await Api.post('/admin/users/' + user.id + '/activate', {
                    role: modal.querySelector('#ac-role').value,
                    manager_id: modal.querySelector('#ac-manager').value || null,
                    entity_id: modal.querySelector('#ac-entity').value || null,
                });
                closeModal();
                toast('Compte activé — l\'utilisateur a été notifié.', 'success');
                onDone();
            } catch (err) { toastError(err); }
        };
    },

    userModal(user, onDone) {
        const modal = openModal({
            title: user ? 'Modifier ' + user.first_name + ' ' + user.last_name : 'Créer un compte utilisateur',
            body:
                '<div class="form-grid">' +
                '<div class="field"><label>Prénom *</label><input id="us-first" value="' + esc(user ? user.first_name : '') + '"></div>' +
                '<div class="field"><label>Nom *</label><input id="us-last" value="' + esc(user ? user.last_name : '') + '"></div>' +
                '</div>' +
                (user ? '' :
                    '<div class="field"><label>Email *</label><input type="email" id="us-email"></div>' +
                    '<div class="field"><label>Mot de passe * (8 caractères min.)</label><input type="password" id="us-pass"></div>') +
                '<div class="form-grid">' +
                '<div class="field"><label>Profil</label><select id="us-role">' + this.roleOptions(user ? user.role : 'client') + '</select></div>' +
                '<div class="field"><label>N+1</label><select id="us-manager">' + this.managerOptions(user ? user.manager_id : '') + '</select></div>' +
                '<div class="field"><label>Entité</label><select id="us-entity">' +
                selectOptions(ContractViews.refs.entities, 'id', 'name', user ? user.entity_id : '', 'Aucune') + '</select></div>' +
                '</div>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="us-save">Enregistrer</button>',
        });
        modal.querySelector('#us-save').onclick = async () => {
            const payload = {
                first_name: modal.querySelector('#us-first').value,
                last_name: modal.querySelector('#us-last').value,
                role: modal.querySelector('#us-role').value,
                manager_id: modal.querySelector('#us-manager').value || null,
                entity_id: modal.querySelector('#us-entity').value || null,
            };
            try {
                if (user) {
                    await Api.put('/admin/users/' + user.id, payload);
                } else {
                    payload.email = modal.querySelector('#us-email').value;
                    payload.password = modal.querySelector('#us-pass').value;
                    await Api.post('/admin/users', payload);
                }
                closeModal();
                toast('Utilisateur enregistré.', 'success');
                onDone();
            } catch (err) { toastError(err); }
        };
    },

    // ---------------- Workflows de validation ----------------

    async renderWorkflows(view) {
        view.innerHTML = spinner();
        try {
            await ContractViews.loadRefs();
            const res = await Api.get('/admin/workflows');
            const workflows = res.data || [];

            view.innerHTML =
                '<div class="card"><div class="card-head"><h2>Workflows de validation</h2>' +
                '<button class="btn btn-sm" id="btn-new-wf">+ Nouveau workflow</button></div>' +
                (workflows.length === 0 ? emptyState('Aucun workflow défini.')
                    : workflows.map((wf) => {
                        const type = ContractViews.refs.types.find((t) => String(t.id) === String(wf.contract_type_id));
                        const entity = ContractViews.refs.entities.find((t) => String(t.id) === String(wf.entity_id));
                        return '<div style="border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px">' +
                            '<div class="card-head"><h3 style="margin:0;font-size:15px">' + esc(wf.name) + ' ' +
                            (wf.is_active === true || wf.is_active === 't' || wf.is_active === '1' ? statusBadge('active') : statusBadge('disabled')) + '</h3>' +
                            '<div class="actions-row">' +
                            '<button class="btn btn-secondary btn-sm" data-edit-wf="' + wf.id + '">Modifier</button>' +
                            '<button class="btn btn-danger btn-sm" data-del-wf="' + wf.id + '">Désactiver</button></div></div>' +
                            '<p class="muted">Champ d\'application : ' + esc(type ? type.name : 'tous types') + ' / ' + esc(entity ? entity.name : 'toutes entités') + '</p>' +
                            '<div class="actions-row">' +
                            (wf.steps || []).map((s) => '<span class="tag">Étape ' + s.step_order + ' — ' + esc(s.name) +
                                ' (' + esc(ROLE_LABELS[s.approver_role] || s.approver_role) + ')</span>').join(' → ') +
                            '</div></div>';
                    }).join('')) +
                '</div>';

            const reload = () => this.renderWorkflows(view);
            view.querySelector('#btn-new-wf').onclick = () => this.workflowModal(null, reload);
            view.querySelectorAll('[data-edit-wf]').forEach((b) => {
                b.onclick = () => this.workflowModal(workflows.find((x) => String(x.id) === b.dataset.editWf), reload);
            });
            view.querySelectorAll('[data-del-wf]').forEach((b) => {
                b.onclick = () => confirmDialog('Désactiver ce workflow ?', async () => {
                    try { await Api.del('/admin/workflows/' + b.dataset.delWf); toast('Workflow désactivé.', 'success'); reload(); }
                    catch (err) { toastError(err); }
                }, true);
            });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    workflowModal(wf, onDone) {
        const steps = wf && wf.steps && wf.steps.length ? wf.steps : [{ name: 'Validation supérieur hiérarchique', approver_role: 'n1' }];
        const stepRow = (s) =>
            '<div class="row wf-step"><input placeholder="Nom de l\'étape" data-s="name" value="' + esc(s.name || '') + '" style="flex:2">' +
            '<select data-s="role" style="flex:1">' +
            ['n1', 'juridique', 'admin'].map((r) => '<option value="' + r + '"' + (s.approver_role === r ? ' selected' : '') + '>' + ROLE_LABELS[r] + '</option>').join('') +
            '</select><button class="btn btn-secondary btn-sm" type="button" onclick="this.parentElement.remove()">✕</button></div>';

        const modal = openModal({
            wide: true,
            title: wf ? 'Modifier le workflow' : 'Nouveau workflow de validation',
            body:
                '<div class="field"><label>Nom du circuit *</label><input id="wf-name" value="' + esc(wf ? wf.name : '') + '"></div>' +
                '<div class="form-grid">' +
                '<div class="field"><label>Type de contrat concerné</label><select id="wf-type">' +
                selectOptions(ContractViews.refs.types, 'id', 'name', wf ? wf.contract_type_id : '', 'Tous les types') + '</select></div>' +
                '<div class="field"><label>Entité concernée</label><select id="wf-entity">' +
                selectOptions(ContractViews.refs.entities, 'id', 'name', wf ? wf.entity_id : '', 'Toutes les entités') + '</select></div>' +
                '</div>' +
                '<div class="field"><label>Étapes de validation (dans l\'ordre)</label>' +
                '<div id="wf-steps" class="step-rows">' + steps.map(stepRow).join('') + '</div>' +
                '<button class="btn btn-secondary btn-sm" type="button" id="wf-add-step">+ Ajouter une étape</button></div>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="wf-save">Enregistrer</button>',
        });

        modal.querySelector('#wf-add-step').onclick = () => {
            const div = document.createElement('div');
            div.innerHTML = stepRow({ name: '', approver_role: 'juridique' });
            modal.querySelector('#wf-steps').appendChild(div.firstChild);
        };

        modal.querySelector('#wf-save').onclick = async () => {
            const stepsData = [];
            modal.querySelectorAll('.wf-step').forEach((row) => {
                const name = row.querySelector('[data-s=name]').value.trim();
                if (name) stepsData.push({ name, approver_role: row.querySelector('[data-s=role]').value });
            });
            const payload = {
                name: modal.querySelector('#wf-name').value,
                contract_type_id: modal.querySelector('#wf-type').value || null,
                entity_id: modal.querySelector('#wf-entity').value || null,
                steps: stepsData,
                is_active: true,
            };
            try {
                if (wf) await Api.put('/admin/workflows/' + wf.id, payload);
                else await Api.post('/admin/workflows', payload);
                closeModal();
                toast('Workflow enregistré.', 'success');
                onDone();
            } catch (err) { toastError(err); }
        };
    },

    // ---------------- Paramétrage des alertes ----------------

    async renderAlertSettings(view) {
        view.innerHTML = spinner();
        try {
            const res = await Api.get('/alerts/settings');
            const settings = res.data || [];
            const global = settings.find((s) => !s.contract_type_id) || {};
            let days = [90, 60, 30, 15, 7];
            try { days = JSON.parse(global.days_before || '[90,60,30,15,7]'); } catch (e) { /* défaut */ }

            view.innerHTML =
                '<div class="card"><div class="card-head"><h2>Alertes automatiques d\'échéance</h2></div>' +
                '<p class="muted">Paliers de déclenchement avant la date de fin des contrats (notifications in-app + email).</p>' +
                '<div class="field"><label>Paliers (jours avant échéance, séparés par des virgules)</label>' +
                '<input id="al-days" value="' + esc(days.join(', ')) + '"></div>' +
                '<div class="actions-row"><button class="btn" id="al-save">Enregistrer</button></div>' +
                '<p class="muted" style="margin-top:14px">La génération des alertes est planifiée quotidiennement côté serveur ' +
                '(<code>php spark alerts:deadlines</code>).</p></div>';

            view.querySelector('#al-save').onclick = async () => {
                const parsed = view.querySelector('#al-days').value
                    .split(',').map((x) => parseInt(x.trim(), 10)).filter((x) => x > 0);
                if (parsed.length === 0) { toast('Saisissez au moins un palier valide.', 'error'); return; }
                try {
                    await Api.put('/alerts/settings', { settings: [{ contract_type_id: null, days_before: parsed, is_active: true }] });
                    toast('Paliers d\'alerte enregistrés.', 'success');
                } catch (err) { toastError(err); }
            };
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    // ---------------- Import / export massifs ----------------

    async renderDataTools(view) {
        view.innerHTML =
            '<div class="card"><div class="card-head"><h2>Import massif de contrats</h2></div>' +
            '<p class="muted">Fichier Excel (.xlsx/.xls) ou CSV. Colonnes reconnues : titre, type (code), entite (code), ' +
            'proprietaire (email), montant, devise, date_debut, date_fin, date_renouvellement, statut, contenu.</p>' +
            '<div class="actions-row" style="align-items:center">' +
            '<input type="file" id="imp-file" accept=".xlsx,.xls,.csv">' +
            '<button class="btn" id="imp-go">Lancer l\'import</button></div></div>' +

            '<div class="card"><div class="card-head"><h2>Extraction de document (scan / PDF)</h2></div>' +
            '<p class="muted">Convertit un contrat papier ou PDF en texte éditable (OCR pour les scans).</p>' +
            '<div class="actions-row" style="align-items:center">' +
            '<input type="file" id="ext-file" accept=".pdf,.png,.jpg,.jpeg,.tiff">' +
            '<button class="btn" id="ext-go">Extraire le texte</button></div>' +
            '<div id="ext-result"></div></div>' +

            '<div class="card"><div class="card-head"><h2>Historique des imports</h2>' +
            '<button class="btn btn-secondary btn-sm" id="jobs-refresh">Actualiser</button></div>' +
            '<div id="jobs-box">' + spinner() + '</div></div>';

        const loadJobs = async () => {
            const box = view.querySelector('#jobs-box');
            try {
                const res = await Api.get('/data/imports?per_page=15');
                const jobs = res.data.items || [];
                box.innerHTML = jobs.length === 0 ? emptyState('Aucun import réalisé.')
                    : '<div class="table-wrap"><table class="data"><thead><tr>' +
                      '<th>#</th><th>Fichier</th><th>Statut</th><th>Lignes</th><th>Importées</th><th>Rejetées</th><th>Date</th><th></th></tr></thead><tbody>' +
                      jobs.map((j) => '<tr><td>' + j.id + '</td><td>' + esc(j.file_name) + '</td>' +
                          '<td>' + statusBadge(j.status) + '</td><td>' + j.total_rows + '</td>' +
                          '<td>' + j.processed_rows + '</td><td>' + j.error_rows + '</td>' +
                          '<td>' + fmtDateTime(j.created_at) + '</td>' +
                          '<td>' + (Number(j.error_rows) > 0 ? '<button class="btn btn-secondary btn-sm" data-errs="' + j.id + '">Erreurs</button>' : '') + '</td></tr>').join('') +
                      '</tbody></table></div>';
                box.querySelectorAll('[data-errs]').forEach((b) => {
                    b.onclick = () => {
                        const job = jobs.find((x) => String(x.id) === b.dataset.errs);
                        let errors = [];
                        try { errors = typeof job.errors === 'string' ? JSON.parse(job.errors) : (job.errors || []); } catch (e) { /* brut */ }
                        openModal({
                            title: 'Erreurs de l\'import #' + job.id,
                            body: '<div class="table-wrap"><table class="data"><thead><tr><th>Ligne</th><th>Erreur</th></tr></thead><tbody>' +
                                errors.map((er) => '<tr><td>' + esc(er.row || '—') + '</td><td>' + esc(er.error) + '</td></tr>').join('') +
                                '</tbody></table></div>',
                        });
                    };
                });
            } catch (err) { box.innerHTML = emptyState(err.message, '⚠️'); }
        };

        view.querySelector('#jobs-refresh').onclick = loadJobs;
        loadJobs();

        view.querySelector('#imp-go').onclick = async () => {
            const file = view.querySelector('#imp-file').files[0];
            if (!file) { toast('Sélectionnez un fichier.', 'error'); return; }
            const fd = new FormData();
            fd.append('file', file);
            try {
                const res = await Api.post('/data/imports', fd);
                toast(res.message || 'Import lancé.', 'success');
                setTimeout(loadJobs, 2500);
            } catch (err) { toastError(err); }
        };

        view.querySelector('#ext-go').onclick = async () => {
            const file = view.querySelector('#ext-file').files[0];
            if (!file) { toast('Sélectionnez un fichier.', 'error'); return; }
            const resultBox = view.querySelector('#ext-result');
            resultBox.innerHTML = spinner();
            const fd = new FormData();
            fd.append('file', file);
            try {
                const res = await Api.post('/data/extract', fd);
                const d = res.data || {};
                resultBox.innerHTML =
                    '<p class="muted" style="margin-top:12px">Source : ' + esc(d.source || '—') + ' — ' + (d.pages || 0) + ' page(s)' +
                    (d.warning ? ' — ⚠️ ' + esc(d.warning) : '') + '</p>' +
                    '<pre class="content-preview">' + esc(d.text || '(aucun texte détecté)') + '</pre>' +
                    (d.text ? '<button class="btn btn-sm" id="ext-use">Créer un contrat à partir de ce texte</button>' : '');
                const useBtn = resultBox.querySelector('#ext-use');
                if (useBtn) useBtn.onclick = () => {
                    ContractViews.wizard = { step: 1, data: { currency: 'EUR', content: d.text } };
                    location.hash = '#/contracts/new';
                };
            } catch (err) {
                resultBox.innerHTML = '';
                toastError(err);
            }
        };
    },

    // ---------------- Journal d'audit ----------------

    async renderAudit(view, page) {
        view.innerHTML = spinner();
        try {
            const params = new URLSearchParams({ page: page || 1, per_page: 25 });
            const state = this.auditState || {};
            ['action', 'resource_type'].forEach((k) => { if (state[k]) params.set(k, state[k]); });

            const res = await Api.get('/admin/audit-logs?' + params.toString());
            const logs = res.data.items || [];

            view.innerHTML =
                '<div class="card"><div class="card-head"><h2>Logs &amp; audits</h2></div>' +
                '<div class="filters">' +
                '<div class="field"><label>Action</label><input id="au-action" value="' + esc(state.action || '') + '" placeholder="login, create, submit…"></div>' +
                '<div class="field"><label>Ressource</label><select id="au-res">' +
                selectOptions([
                    { v: 'contract', l: 'Contrat' }, { v: 'user', l: 'Utilisateur' }, { v: 'template', l: 'Modèle' },
                    { v: 'clause', l: 'Clause' }, { v: 'workflow', l: 'Workflow' }, { v: 'import_job', l: 'Import' },
                ], 'v', 'l', state.resource_type, 'Toutes') + '</select></div>' +
                '<button class="btn btn-sm" id="au-apply">Filtrer</button></div>' +
                (logs.length === 0 ? emptyState('Aucune entrée d\'audit.')
                    : '<div class="table-wrap"><table class="data"><thead><tr>' +
                      '<th>Date</th><th>Utilisateur</th><th>Action</th><th>Ressource</th><th>Détails</th><th>IP</th></tr></thead><tbody>' +
                      logs.map((l) => '<tr><td>' + fmtDateTime(l.created_at) + '</td><td>#' + esc(l.user_id || '—') + '</td>' +
                          '<td><span class="tag">' + esc(l.action) + '</span></td>' +
                          '<td>' + esc(l.resource_type) + (l.resource_id ? ' #' + l.resource_id : '') + '</td>' +
                          '<td class="muted" style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(l.details || '') + '</td>' +
                          '<td class="muted">' + esc(l.ip_address || '') + '</td></tr>').join('') +
                      '</tbody></table></div>') +
                paginationBar(res.data.pagination) + '</div>';

            view.querySelector('#au-apply').onclick = () => {
                this.auditState = {
                    action: view.querySelector('#au-action').value.trim(),
                    resource_type: view.querySelector('#au-res').value,
                };
                this.renderAudit(view, 1);
            };
            view.querySelectorAll('[data-page]').forEach((b) => { b.onclick = () => this.renderAudit(view, Number(b.dataset.page)); });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },
};
