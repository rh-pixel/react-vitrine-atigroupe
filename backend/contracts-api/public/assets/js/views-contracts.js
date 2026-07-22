/* ============================================================
   Vues : contrats (liste, création 3 étapes, détail, validations)
   ============================================================ */
'use strict';

const ContractViews = {
    refs: { types: [], entities: [], templates: [] },

    async loadRefs() {
        const [types, entities] = await Promise.all([
            Api.get('/contract-types'),
            Api.get('/entities'),
        ]);
        this.refs.types = types.data || [];
        this.refs.entities = entities.data || [];
    },

    // ---------------- Liste des contrats ----------------

    async renderList(view, page) {
        view.innerHTML = spinner();
        try {
            await this.loadRefs();
            const state = this.listState || {};
            const params = new URLSearchParams({ page: page || 1, per_page: 15 });
            ['q', 'status', 'contract_type_id', 'entity_id'].forEach((k) => { if (state[k]) params.set(k, state[k]); });

            const res = await Api.get('/contracts?' + params.toString());
            const items = res.data.items || [];
            const pg = res.data.pagination;

            let html = '<div class="card"><div class="card-head"><h2>' +
                (Api.user.role === 'client' ? 'Mes contrats' : 'Contrats') + '</h2>' +
                '<div class="actions-row">' +
                '<button class="btn btn-secondary btn-sm" id="btn-export">Exporter</button>' +
                '<a class="btn btn-sm" href="#/contracts/new">+ Nouveau contrat</a></div></div>';

            html += '<div class="filters">' +
                '<div class="field"><label>Recherche</label><input id="f-q" placeholder="Titre, référence, contenu…" value="' + esc(state.q || '') + '"></div>' +
                '<div class="field"><label>Statut</label><select id="f-status">' +
                selectOptions(Object.keys(STATUS_LABELS).slice(0, 10).map((s) => ({ v: s, l: STATUS_LABELS[s] })), 'v', 'l', state.status, 'Tous') + '</select></div>' +
                '<div class="field"><label>Type</label><select id="f-type">' + selectOptions(this.refs.types, 'id', 'name', state.contract_type_id, 'Tous') + '</select></div>' +
                '<div class="field"><label>Entité</label><select id="f-entity">' + selectOptions(this.refs.entities, 'id', 'name', state.entity_id, 'Toutes') + '</select></div>' +
                '<button class="btn btn-sm" id="f-apply">Filtrer</button>' +
                '</div>';

            html += items.length === 0
                ? emptyState('Aucun contrat trouvé.')
                : '<div class="table-wrap"><table class="data"><thead><tr>' +
                  '<th>Référence</th><th>Titre</th><th>Type</th><th>Entité</th><th>Statut</th><th>Montant</th><th>Échéance</th><th>Modifié le</th>' +
                  '</tr></thead><tbody>' +
                  items.map((c) => {
                      const type = this.refs.types.find((t) => String(t.id) === String(c.contract_type_id));
                      const entity = this.refs.entities.find((t) => String(t.id) === String(c.entity_id));
                      return '<tr class="clickable" onclick="location.hash=\'#/contracts/' + c.id + '\'">' +
                          '<td><strong>' + esc(c.reference) + '</strong></td><td>' + esc(c.title) + '</td>' +
                          '<td>' + esc(type ? type.name : '—') + '</td><td>' + esc(entity ? entity.name : '—') + '</td>' +
                          '<td>' + statusBadge(c.status) + '</td><td>' + fmtMoney(c.amount, c.currency) + '</td>' +
                          '<td>' + fmtDate(c.end_date) + '</td><td>' + fmtDate(c.updated_at) + '</td></tr>';
                  }).join('') + '</tbody></table></div>';

            html += paginationBar(pg);
            html += '</div>';
            view.innerHTML = html;

            view.querySelector('#f-apply').onclick = () => {
                this.listState = {
                    q: view.querySelector('#f-q').value.trim(),
                    status: view.querySelector('#f-status').value,
                    contract_type_id: view.querySelector('#f-type').value,
                    entity_id: view.querySelector('#f-entity').value,
                };
                this.renderList(view, 1);
            };
            view.querySelector('#f-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') view.querySelector('#f-apply').click(); });
            view.querySelectorAll('[data-page]').forEach((b) => { b.onclick = () => this.renderList(view, Number(b.dataset.page)); });
            view.querySelector('#btn-export').onclick = () => this.exportModal();
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    exportModal() {
        const modal = openModal({
            title: 'Exporter les contrats',
            body:
                '<div class="field"><label>Format</label><select id="exp-format">' +
                '<option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV</option>' +
                '<option value="pdf">PDF</option><option value="docx">Word (.docx)</option>' +
                '<option value="txt">Texte (.txt)</option></select></div>' +
                '<p class="muted">L\'export applique les filtres courants de la liste.</p>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="exp-go">Exporter</button>',
        });
        modal.querySelector('#exp-go').onclick = async () => {
            const fmt = modal.querySelector('#exp-format').value;
            const filters = {};
            const s = this.listState || {};
            if (s.status) filters.status = s.status;
            if (s.contract_type_id) filters.contract_type_id = s.contract_type_id;
            if (s.entity_id) filters.entity_id = s.entity_id;
            if (s.q) filters.q = s.q;
            closeModal();
            toast('Génération de l\'export en cours…');
            try {
                await Api.download('POST', '/data/exports', { format: fmt, filters }, 'contrats-export.' + fmt);
            } catch (err) { toastError(err); }
        };
    },

    // ---------------- Assistant de création (3 étapes) ----------------

    async renderCreate(view) {
        view.innerHTML = spinner();
        try {
            await this.loadRefs();
            const canUseTemplates = true;
            const tpl = await Api.get('/templates');
            this.refs.templates = tpl.data || [];
            this.wizard = { step: 1, data: { currency: 'EUR' } };
            this.drawWizard(view);
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    drawWizard(view) {
        const w = this.wizard;
        const stepClass = (n) => (w.step === n ? 'active' : w.step > n ? 'done' : '');

        let body = '';
        if (w.step === 1) body = this.wizardStep1();
        if (w.step === 2) body = this.wizardStep2();
        if (w.step === 3) body = this.wizardStep3();

        view.innerHTML =
            '<div class="card"><div class="card-head"><h2>Créer un contrat</h2>' +
            '<a class="btn btn-ghost" href="#/contracts">Annuler</a></div>' +
            '<div class="steps">' +
            '<div class="step ' + stepClass(1) + '" data-n="1">Informations générales</div>' +
            '<div class="step ' + stepClass(2) + '" data-n="2">Éléments contractuels</div>' +
            '<div class="step ' + stepClass(3) + '" data-n="3">Vérification &amp; soumission</div>' +
            '</div>' +
            '<div id="wizard-body">' + body + '</div>' +
            '<div class="actions-row" style="margin-top:18px;justify-content:flex-end">' +
            (w.step > 1 ? '<button class="btn btn-secondary" id="wz-prev">&laquo; Précédent</button>' : '') +
            (w.step < 3 ? '<button class="btn" id="wz-next">Suivant &raquo;</button>' : '') +
            (w.step === 3 ? '<button class="btn btn-secondary" id="wz-save">Enregistrer en brouillon</button>' +
                '<button class="btn btn-success" id="wz-submit">Créer et soumettre</button>' : '') +
            '</div></div>';

        const bodyEl = view.querySelector('#wizard-body');

        const tplSelect = bodyEl.querySelector('#wz-template');
        if (tplSelect) {
            tplSelect.onchange = () => {
                const t = this.refs.templates.find((x) => String(x.id) === tplSelect.value);
                if (t) {
                    w.data.template_id = t.id;
                    w.data.content = t.content;
                    if (t.contract_type_id) w.data.contract_type_id = t.contract_type_id;
                    toast('Modèle « ' + t.name + ' » appliqué.');
                    this.drawWizard(view);
                }
            };
        }

        const collect = () => {
            Object.assign(w.data, formData(bodyEl));
            // Parties (étape 2) : lignes nom/rôle -> tableau d'objets
            const parties = [];
            bodyEl.querySelectorAll('.party-row').forEach((row) => {
                const name = row.querySelector('[data-p=name]').value.trim();
                const role = row.querySelector('[data-p=role]').value.trim();
                if (name) parties.push({ nom: name, role: role });
            });
            if (parties.length) w.data.parties = parties;
        };

        const prev = view.querySelector('#wz-prev');
        const next = view.querySelector('#wz-next');
        if (prev) prev.onclick = () => { collect(); w.step--; this.drawWizard(view); };
        if (next) next.onclick = () => {
            collect();
            if (w.step === 1 && (!w.data.title || !w.data.contract_type_id)) {
                toast('Le titre et le type de contrat sont obligatoires.', 'error');
                return;
            }
            w.step++;
            this.drawWizard(view);
        };

        const addParty = bodyEl.querySelector('#add-party');
        if (addParty) addParty.onclick = () => {
            const rows = bodyEl.querySelector('#party-rows');
            const div = document.createElement('div');
            div.className = 'row party-row';
            div.innerHTML = '<input placeholder="Nom de la partie" data-p="name" style="flex:2">' +
                '<input placeholder="Rôle (client, fournisseur…)" data-p="role" style="flex:1">' +
                '<button class="btn btn-secondary btn-sm" type="button">✕</button>';
            div.querySelector('button').onclick = () => div.remove();
            rows.appendChild(div);
        };

        const doCreate = async (submitAfter) => {
            try {
                const payload = Object.assign({}, w.data);
                if (payload.amount) payload.amount = Number(String(payload.amount).replace(',', '.'));
                const res = await Api.post('/contracts', payload);
                const contract = res.data;
                if (submitAfter) {
                    await Api.post('/contracts/' + contract.id + '/submit');
                    toast('Contrat ' + contract.reference + ' créé et soumis pour validation.', 'success');
                } else {
                    toast('Contrat ' + contract.reference + ' enregistré en brouillon.', 'success');
                }
                location.hash = '#/contracts/' + contract.id;
            } catch (err) { toastError(err); }
        };
        const save = view.querySelector('#wz-save');
        const submit = view.querySelector('#wz-submit');
        if (save) save.onclick = () => doCreate(false);
        if (submit) submit.onclick = () => doCreate(true);
    },

    wizardStep1() {
        const d = this.wizard.data;
        const isLegal = ['juridique', 'admin'].includes(Api.user.role);
        return '<div class="form-grid">' +
            '<div class="field"><label>Type de contrat *</label><select name="contract_type_id">' +
            selectOptions(this.refs.types, 'id', 'name', d.contract_type_id, 'Sélectionner…') + '</select></div>' +
            '<div class="field"><label>Entité concernée</label><select name="entity_id">' +
            selectOptions(this.refs.entities, 'id', 'name', d.entity_id, 'Sélectionner…') + '</select></div>' +
            '</div>' +
            '<div class="field"><label>Titre du contrat *</label><input name="title" value="' + esc(d.title || '') + '" placeholder="Ex. : Contrat de maintenance informatique 2026"></div>' +
            '<div class="field"><label>Description / contexte</label><textarea name="description">' + esc(d.description || '') + '</textarea></div>' +
            (this.refs.templates.length
                ? '<div class="field"><label>' + (isLegal ? 'Partir d\'un modèle de la bibliothèque' : 'Modèle de référence') + '</label>' +
                  '<select id="wz-template">' + selectOptions(this.refs.templates, 'id', 'name', d.template_id, 'Aucun modèle') + '</select>' +
                  '<span class="hint">Le contenu du modèle est repris et reste modifiable à l\'étape 2.</span></div>'
                : '');
    },

    wizardStep2() {
        const d = this.wizard.data;
        const parties = d.parties || [];
        return '<div class="form-grid">' +
            '<div class="field"><label>Montant</label><input name="amount" value="' + esc(d.amount || '') + '" placeholder="Ex. : 15000"></div>' +
            '<div class="field"><label>Devise</label><select name="currency">' +
            ['EUR', 'USD', 'XOF', 'MAD', 'GBP'].map((c) => '<option' + (d.currency === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
            '<div class="field"><label>Date de début</label><input type="date" name="start_date" value="' + esc(d.start_date || '') + '"></div>' +
            '<div class="field"><label>Date de fin (échéance)</label><input type="date" name="end_date" value="' + esc(d.end_date || '') + '"></div>' +
            '<div class="field"><label>Date de renouvellement</label><input type="date" name="renewal_date" value="' + esc(d.renewal_date || '') + '"></div>' +
            '</div>' +
            '<div class="field"><label>Parties au contrat</label>' +
            '<div id="party-rows" class="step-rows">' +
            (parties.length ? parties.map((p) =>
                '<div class="row party-row"><input data-p="name" value="' + esc(p.nom) + '" style="flex:2">' +
                '<input data-p="role" value="' + esc(p.role || '') + '" style="flex:1">' +
                '<button class="btn btn-secondary btn-sm" type="button" onclick="this.parentElement.remove()">✕</button></div>').join('')
            : '') +
            '</div>' +
            '<button class="btn btn-secondary btn-sm" type="button" id="add-party">+ Ajouter une partie</button></div>' +
            '<div class="field"><label>Clauses et contenu du contrat</label>' +
            '<textarea name="content" style="min-height:220px" placeholder="Rédigez ou collez ici les clauses du contrat…">' + esc(d.content || '') + '</textarea></div>';
    },

    wizardStep3() {
        const d = this.wizard.data;
        const type = this.refs.types.find((t) => String(t.id) === String(d.contract_type_id));
        const entity = this.refs.entities.find((t) => String(t.id) === String(d.entity_id));
        return '<dl class="kv">' +
            '<dt>Titre</dt><dd>' + esc(d.title || '—') + '</dd>' +
            '<dt>Type de contrat</dt><dd>' + esc(type ? type.name : '—') + '</dd>' +
            '<dt>Entité</dt><dd>' + esc(entity ? entity.name : '—') + '</dd>' +
            '<dt>Montant</dt><dd>' + fmtMoney(d.amount, d.currency) + '</dd>' +
            '<dt>Période</dt><dd>' + fmtDate(d.start_date) + ' → ' + fmtDate(d.end_date) + '</dd>' +
            '<dt>Renouvellement</dt><dd>' + fmtDate(d.renewal_date) + '</dd>' +
            '<dt>Parties</dt><dd>' + ((d.parties || []).map((p) => esc(p.nom) + (p.role ? ' (' + esc(p.role) + ')' : '')).join(', ') || '—') + '</dd>' +
            '</dl>' +
            '<h3 style="font-size:14px;margin-top:16px">Aperçu du contenu</h3>' +
            '<pre class="content-preview">' + esc(d.content || '(aucun contenu)') + '</pre>' +
            '<p class="muted">« Créer et soumettre » lance immédiatement le circuit de validation applicable.</p>';
    },

    // ---------------- Détail d'un contrat ----------------

    async renderDetail(view, id) {
        view.innerHTML = spinner();
        try {
            await this.loadRefs();
            const res = await Api.get('/contracts/' + id);
            const c = res.data;
            const role = Api.user.role;
            const isOwner = String(c.owner_id) === String(Api.user.id);
            const isLegal = ['juridique', 'admin'].includes(role);
            const type = this.refs.types.find((t) => String(t.id) === String(c.contract_type_id));
            const entity = this.refs.entities.find((t) => String(t.id) === String(c.entity_id));

            let actions = '';
            if ((isOwner || isLegal) && ['draft', 'rejected'].includes(c.status)) {
                actions += '<button class="btn btn-success" id="act-submit">Soumettre pour validation</button>';
            }
            if (c.status === 'pending_validation' && ['n1', 'juridique', 'admin'].includes(role)) {
                actions += '<button class="btn btn-success" id="act-approve">✓ Approuver</button>' +
                    '<button class="btn btn-warning" id="act-changes">Demander des modifications</button>' +
                    '<button class="btn btn-danger" id="act-reject">✗ Rejeter</button>';
            }
            if (isLegal && ['validated', 'active', 'expired'].includes(c.status)) {
                actions += '<button class="btn btn-secondary" id="act-close">Clôturer</button>';
            }
            if (isLegal && ['terminated', 'expired', 'validated', 'rejected'].includes(c.status)) {
                actions += '<button class="btn btn-secondary" id="act-archive">Archiver</button>';
            }
            actions += '<button class="btn btn-secondary" id="act-upload">Déposer un document</button>';
            if (c.file_path) actions += '<button class="btn btn-secondary" id="act-download">Télécharger le document</button>';

            let parties = '—';
            try {
                const p = typeof c.parties === 'string' ? JSON.parse(c.parties) : c.parties;
                if (Array.isArray(p)) parties = p.map((x) => esc(x.nom || '') + (x.role ? ' (' + esc(x.role) + ')' : '')).join(', ');
                else if (p) parties = esc(JSON.stringify(p));
            } catch (e) { /* parties non JSON */ }

            view.innerHTML =
                '<div class="card"><div class="card-head">' +
                '<h2>' + esc(c.reference) + ' — ' + esc(c.title) + ' &nbsp;' + statusBadge(c.status) + '</h2>' +
                '<a class="btn btn-ghost" href="#/contracts">&laquo; Retour à la liste</a></div>' +
                '<dl class="kv">' +
                '<dt>Type</dt><dd>' + esc(type ? type.name : '—') + '</dd>' +
                '<dt>Entité</dt><dd>' + esc(entity ? entity.name : '—') + '</dd>' +
                '<dt>Montant</dt><dd>' + fmtMoney(c.amount, c.currency) + '</dd>' +
                '<dt>Période</dt><dd>' + fmtDate(c.start_date) + ' → ' + fmtDate(c.end_date) + '</dd>' +
                '<dt>Renouvellement</dt><dd>' + fmtDate(c.renewal_date) + '</dd>' +
                '<dt>Parties</dt><dd>' + parties + '</dd>' +
                '<dt>Description</dt><dd>' + esc(c.description || '—') + '</dd>' +
                '<dt>Version courante</dt><dd>v' + esc(c.current_version) + '</dd>' +
                '</dl>' +
                '<div class="actions-row" style="margin-top:16px">' + actions + '</div></div>' +

                '<div class="card"><div class="card-head"><h2>Contenu du contrat</h2>' +
                ((isOwner && ['draft', 'rejected'].includes(c.status)) || isLegal
                    ? '<button class="btn btn-secondary btn-sm" id="act-newversion">Nouvelle version</button>' : '') +
                '</div><pre class="content-preview">' + esc(c.content || '(aucun contenu)') + '</pre></div>' +

                '<div class="card"><div class="card-head"><h2>Versions</h2><div class="actions-row">' +
                '<select id="cmp-from" class="btn-sm"></select><select id="cmp-to" class="btn-sm"></select>' +
                '<button class="btn btn-secondary btn-sm" id="btn-compare">Comparer</button></div></div>' +
                '<div id="versions-box">' + spinner() + '</div><div id="diff-box"></div></div>' +

                '<div class="card"><h2>Circuit de validation &amp; historique</h2><div id="history-box">' + spinner() + '</div></div>';

            this.bindDetailActions(view, c);
            this.loadVersions(view, c);
            this.loadHistory(view, c.id);
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    bindDetailActions(view, c) {
        const q = (sel) => view.querySelector(sel);
        const reload = () => this.renderDetail(view, c.id);

        const bind = (sel, fn) => { const el = q(sel); if (el) el.onclick = fn; };

        bind('#act-submit', () => confirmDialog('Soumettre ce contrat pour validation ?', async () => {
            try { await Api.post('/contracts/' + c.id + '/submit'); toast('Contrat soumis.', 'success'); reload(); }
            catch (err) { toastError(err); }
        }));

        const decision = (endpoint, label) => () => {
            const modal = openModal({
                title: label,
                body: '<div class="field"><label>Commentaire (optionnel)</label><textarea id="dec-comment"></textarea></div>',
                footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="dec-ok">Confirmer</button>',
            });
            modal.querySelector('#dec-ok').onclick = async () => {
                try {
                    await Api.post('/contracts/' + c.id + '/validations/' + endpoint, { comment: modal.querySelector('#dec-comment').value });
                    closeModal();
                    toast('Décision enregistrée.', 'success');
                    reload();
                } catch (err) { toastError(err); }
            };
        };
        bind('#act-approve', decision('approve', 'Approuver le contrat'));
        bind('#act-reject', decision('reject', 'Rejeter le contrat'));
        bind('#act-changes', decision('request-changes', 'Demander des modifications'));

        bind('#act-close', () => confirmDialog('Clôturer ce contrat ?', async () => {
            try { await Api.post('/contracts/' + c.id + '/close'); toast('Contrat clôturé.', 'success'); reload(); }
            catch (err) { toastError(err); }
        }));
        bind('#act-archive', () => confirmDialog('Archiver ce contrat ?', async () => {
            try { await Api.post('/contracts/' + c.id + '/archive'); toast('Contrat archivé.', 'success'); reload(); }
            catch (err) { toastError(err); }
        }));

        bind('#act-upload', () => {
            const modal = openModal({
                title: 'Déposer un document (contrat signé, scan…)',
                body: '<div class="field"><label>Fichier (pdf, doc, docx, png, jpg)</label><input type="file" id="up-file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"></div>',
                footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="up-go">Déposer</button>',
            });
            modal.querySelector('#up-go').onclick = async () => {
                const file = modal.querySelector('#up-file').files[0];
                if (!file) { toast('Sélectionnez un fichier.', 'error'); return; }
                const fd = new FormData();
                fd.append('file', file);
                try {
                    await Api.post('/contracts/' + c.id + '/upload', fd);
                    closeModal();
                    toast('Document déposé.', 'success');
                    reload();
                } catch (err) { toastError(err); }
            };
        });

        bind('#act-download', async () => {
            try { await Api.download('GET', '/contracts/' + c.id + '/download', null, c.reference + '.pdf'); }
            catch (err) { toastError(err); }
        });

        bind('#act-newversion', () => {
            const modal = openModal({
                wide: true,
                title: 'Nouvelle version du contrat',
                body: '<div class="field"><label>Contenu</label><textarea id="nv-content" style="min-height:260px">' + esc(c.content || '') + '</textarea></div>' +
                    '<div class="field"><label>Résumé des modifications</label><input id="nv-summary" placeholder="Ex. : mise à jour de la clause de résiliation"></div>',
                footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="nv-go">Enregistrer la version</button>',
            });
            modal.querySelector('#nv-go').onclick = async () => {
                try {
                    await Api.post('/contracts/' + c.id + '/versions', {
                        content: modal.querySelector('#nv-content').value,
                        change_summary: modal.querySelector('#nv-summary').value,
                    });
                    closeModal();
                    toast('Nouvelle version enregistrée.', 'success');
                    reload();
                } catch (err) { toastError(err); }
            };
        });
    },

    async loadVersions(view, c) {
        const box = view.querySelector('#versions-box');
        try {
            const res = await Api.get('/contracts/' + c.id + '/versions');
            const versions = res.data || [];
            box.innerHTML = versions.length === 0
                ? emptyState('Aucune version.')
                : '<div class="table-wrap"><table class="data"><thead><tr><th>Version</th><th>Résumé</th><th>Date</th></tr></thead><tbody>' +
                  versions.map((v) => '<tr><td><strong>v' + v.version_number + '</strong></td>' +
                      '<td>' + esc(v.change_summary || '—') + '</td><td>' + fmtDateTime(v.created_at) + '</td></tr>').join('') +
                  '</tbody></table></div>';

            const opts = versions.map((v) => '<option value="' + v.version_number + '">v' + v.version_number + '</option>').join('');
            view.querySelector('#cmp-from').innerHTML = opts;
            view.querySelector('#cmp-to').innerHTML = opts;
            if (versions.length > 1) {
                view.querySelector('#cmp-from').value = versions[versions.length - 1].version_number;
                view.querySelector('#cmp-to').value = versions[0].version_number;
            }
            view.querySelector('#btn-compare').onclick = async () => {
                const from = view.querySelector('#cmp-from').value;
                const to = view.querySelector('#cmp-to').value;
                const diffBox = view.querySelector('#diff-box');
                diffBox.innerHTML = spinner();
                try {
                    const d = await Api.get('/contracts/' + c.id + '/versions/compare?from=' + from + '&to=' + to);
                    diffBox.innerHTML = '<h3 style="font-size:14px;margin-top:14px">Comparaison v' + from + ' → v' + to +
                        ' <span class="tag">vert = ajouté</span> <span class="tag">rouge = supprimé</span></h3>' +
                        '<div class="diff">' + d.data.diff.map((l) =>
                            '<div class="dl ' + l.type + '">' + (esc(l.line) || '&nbsp;') + '</div>').join('') + '</div>';
                } catch (err) { diffBox.innerHTML = emptyState(err.message, '⚠️'); }
            };
        } catch (err) { box.innerHTML = emptyState(err.message, '⚠️'); }
    },

    async loadHistory(view, id) {
        const box = view.querySelector('#history-box');
        try {
            const res = await Api.get('/contracts/' + id + '/history');
            const { audit, validations } = res.data;

            let html = '';
            if (validations && validations.length) {
                html += '<h3 style="font-size:14px">Étapes de validation</h3><div class="table-wrap"><table class="data"><thead><tr>' +
                    '<th>Étape</th><th>Rôle approbateur</th><th>Décision</th><th>Commentaire</th><th>Date</th></tr></thead><tbody>' +
                    validations.map((v) => '<tr><td>' + v.step_order + '</td><td>' + esc(ROLE_LABELS[v.approver_role] || v.approver_role) + '</td>' +
                        '<td>' + statusBadge(v.status === 'approved' ? 'validated' : v.status === 'changes_requested' ? 'pending_validation' : v.status) + '</td>' +
                        '<td>' + esc(v.comment || '—') + '</td><td>' + fmtDateTime(v.acted_at) + '</td></tr>').join('') +
                    '</tbody></table></div>';
            }
            const ACTION_LABELS = {
                create: 'Création', update: 'Modification', submit: 'Soumission',
                validation_approve: 'Approbation', validation_reject: 'Rejet',
                validation_request_changes: 'Demande de modifications', new_version: 'Nouvelle version',
                upload_file: 'Dépôt de document', download_file: 'Téléchargement', close: 'Clôture', archive: 'Archivage',
            };
            html += '<h3 style="font-size:14px;margin-top:14px">Journal d\'audit</h3>';
            html += (audit || []).length === 0
                ? '<p class="muted">Aucune action enregistrée.</p>'
                : '<div class="table-wrap"><table class="data"><thead><tr><th>Action</th><th>Utilisateur</th><th>Date</th></tr></thead><tbody>' +
                  audit.map((a) => '<tr><td>' + esc(ACTION_LABELS[a.action] || a.action) + '</td>' +
                      '<td>#' + esc(a.user_id || '—') + '</td><td>' + fmtDateTime(a.created_at) + '</td></tr>').join('') +
                  '</tbody></table></div>';
            box.innerHTML = html;
        } catch (err) { box.innerHTML = emptyState(err.message, '⚠️'); }
    },

    // ---------------- Validations en attente ----------------

    async renderValidations(view) {
        view.innerHTML = spinner();
        try {
            const res = await Api.get('/validations/pending');
            const items = res.data || [];
            let html = '<div class="card"><div class="card-head"><h2>Contrats en attente de ma validation</h2></div>';
            html += items.length === 0
                ? emptyState('Aucun contrat en attente de votre validation.', '✅')
                : '<div class="table-wrap"><table class="data"><thead><tr>' +
                  '<th>Référence</th><th>Titre</th><th>Montant</th><th>Étape</th><th></th></tr></thead><tbody>' +
                  items.map((it) => '<tr><td><strong>' + esc(it.contract.reference) + '</strong></td>' +
                      '<td>' + esc(it.contract.title) + '</td><td>' + fmtMoney(it.contract.amount, it.contract.currency) + '</td>' +
                      '<td>Étape ' + it.step.step_order + ' — ' + esc(ROLE_LABELS[it.step.approver_role] || it.step.approver_role) + '</td>' +
                      '<td><a class="btn btn-sm" href="#/contracts/' + it.contract.id + '">Examiner</a></td></tr>').join('') +
                  '</tbody></table></div>';
            html += '</div>';

            if (['n1', 'admin'].includes(Api.user.role)) {
                html += '<div class="card"><div class="card-head"><h2>Contrats de mon équipe</h2></div><div id="team-box">' + spinner() + '</div></div>';
            }
            view.innerHTML = html;

            const teamBox = view.querySelector('#team-box');
            if (teamBox) {
                try {
                    const team = await Api.get('/validations/team');
                    const rows = team.data || [];
                    teamBox.innerHTML = rows.length === 0
                        ? emptyState('Aucun collaborateur rattaché ou aucun contrat.', '👥')
                        : '<div class="table-wrap"><table class="data"><thead><tr>' +
                          '<th>Référence</th><th>Titre</th><th>Statut</th><th>Échéance</th></tr></thead><tbody>' +
                          rows.map((r) => '<tr class="clickable" onclick="location.hash=\'#/contracts/' + r.id + '\'">' +
                              '<td>' + esc(r.reference) + '</td><td>' + esc(r.title) + '</td>' +
                              '<td>' + statusBadge(r.status) + '</td><td>' + fmtDate(r.end_date) + '</td></tr>').join('') +
                          '</tbody></table></div>';
                } catch (err) { teamBox.innerHTML = emptyState(err.message, '⚠️'); }
            }
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },
};
