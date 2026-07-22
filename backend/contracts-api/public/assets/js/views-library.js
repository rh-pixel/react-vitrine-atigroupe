/* ============================================================
   Vues : bibliothèque (modèles + clauses) et calendrier
   ============================================================ */
'use strict';

const LibraryViews = {
    // ---------------- Bibliothèque ----------------

    async renderLibrary(view) {
        view.innerHTML = spinner();
        const isLegal = ['juridique', 'admin'].includes(Api.user.role);
        try {
            await ContractViews.loadRefs();
            const [tplRes, clRes] = await Promise.all([Api.get('/templates'), Api.get('/clauses')]);
            const templates = tplRes.data || [];
            const clauses = clRes.data || [];

            view.innerHTML =
                '<div class="card"><div class="card-head"><h2>Modèles de contrats</h2>' +
                (isLegal ? '<button class="btn btn-sm" id="btn-new-tpl">+ Nouveau modèle</button>' : '') + '</div>' +
                (templates.length === 0 ? emptyState('Aucun modèle disponible.')
                    : '<div class="table-wrap"><table class="data"><thead><tr>' +
                      '<th>Nom</th><th>Type de contrat</th><th>Statut</th><th>Mis à jour</th><th></th></tr></thead><tbody>' +
                      templates.map((t) => {
                          const type = ContractViews.refs.types.find((x) => String(x.id) === String(t.contract_type_id));
                          return '<tr><td><strong>' + esc(t.name) + '</strong><br><small class="muted">' + esc(t.description || '') + '</small></td>' +
                              '<td>' + esc(type ? type.name : '—') + '</td><td>' + statusBadge(t.status) + '</td>' +
                              '<td>' + fmtDate(t.updated_at) + '</td>' +
                              '<td class="actions-row">' +
                              '<button class="btn btn-secondary btn-sm" data-view-tpl="' + t.id + '">Consulter</button>' +
                              (isLegal ? '<button class="btn btn-secondary btn-sm" data-edit-tpl="' + t.id + '">Modifier</button>' +
                                  '<button class="btn btn-secondary btn-sm" data-arch-tpl="' + t.id + '">Archiver</button>' : '') +
                              '</td></tr>';
                      }).join('') + '</tbody></table></div>') +
                '</div>' +

                '<div class="card"><div class="card-head"><h2>Clauses juridiques réutilisables</h2>' +
                (isLegal ? '<button class="btn btn-sm" id="btn-new-clause">+ Nouvelle clause</button>' : '') + '</div>' +
                (clauses.length === 0 ? emptyState('Aucune clause enregistrée.')
                    : '<div class="table-wrap"><table class="data"><thead><tr>' +
                      '<th>Titre</th><th>Catégorie</th><th></th></tr></thead><tbody>' +
                      clauses.map((cl) => '<tr><td><strong>' + esc(cl.title) + '</strong></td>' +
                          '<td>' + (cl.category ? '<span class="tag">' + esc(cl.category) + '</span>' : '—') + '</td>' +
                          '<td class="actions-row"><button class="btn btn-secondary btn-sm" data-view-cl="' + cl.id + '">Consulter</button>' +
                          (isLegal ? '<button class="btn btn-secondary btn-sm" data-edit-cl="' + cl.id + '">Modifier</button>' : '') +
                          '</td></tr>').join('') + '</tbody></table></div>') +
                '</div>';

            const reload = () => this.renderLibrary(view);

            const newTpl = view.querySelector('#btn-new-tpl');
            if (newTpl) newTpl.onclick = () => this.templateModal(null, reload);
            const newCl = view.querySelector('#btn-new-clause');
            if (newCl) newCl.onclick = () => this.clauseModal(null, reload);

            view.querySelectorAll('[data-view-tpl]').forEach((b) => {
                b.onclick = () => {
                    const t = templates.find((x) => String(x.id) === b.dataset.viewTpl);
                    openModal({ wide: true, title: t.name, body: '<pre class="content-preview">' + esc(t.content) + '</pre>' });
                };
            });
            view.querySelectorAll('[data-edit-tpl]').forEach((b) => {
                b.onclick = () => this.templateModal(templates.find((x) => String(x.id) === b.dataset.editTpl), reload);
            });
            view.querySelectorAll('[data-arch-tpl]').forEach((b) => {
                b.onclick = () => confirmDialog('Archiver ce modèle ?', async () => {
                    try { await Api.post('/templates/' + b.dataset.archTpl + '/archive'); toast('Modèle archivé.', 'success'); reload(); }
                    catch (err) { toastError(err); }
                });
            });
            view.querySelectorAll('[data-view-cl]').forEach((b) => {
                b.onclick = () => {
                    const cl = clauses.find((x) => String(x.id) === b.dataset.viewCl);
                    openModal({ wide: true, title: cl.title, body: '<pre class="content-preview">' + esc(cl.content) + '</pre>' });
                };
            });
            view.querySelectorAll('[data-edit-cl]').forEach((b) => {
                b.onclick = () => this.clauseModal(clauses.find((x) => String(x.id) === b.dataset.editCl), reload);
            });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },

    templateModal(tpl, onDone) {
        const modal = openModal({
            wide: true,
            title: tpl ? 'Modifier le modèle' : 'Nouveau modèle de contrat',
            body:
                '<div class="form-grid">' +
                '<div class="field"><label>Nom *</label><input id="tp-name" value="' + esc(tpl ? tpl.name : '') + '"></div>' +
                '<div class="field"><label>Type de contrat</label><select id="tp-type">' +
                selectOptions(ContractViews.refs.types, 'id', 'name', tpl ? tpl.contract_type_id : '', 'Générique') + '</select></div>' +
                '<div class="field"><label>Statut</label><select id="tp-status">' +
                ['draft', 'published', 'archived'].map((s) => '<option value="' + s + '"' + (tpl && tpl.status === s ? ' selected' : '') + '>' + STATUS_LABELS[s] + '</option>').join('') +
                '</select></div></div>' +
                '<div class="field"><label>Description</label><input id="tp-desc" value="' + esc(tpl ? tpl.description || '' : '') + '"></div>' +
                '<div class="field"><label>Contenu (utilisez {{variable}} pour les champs dynamiques)</label>' +
                '<textarea id="tp-content" style="min-height:240px">' + esc(tpl ? tpl.content : '') + '</textarea></div>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="tp-save">Enregistrer</button>',
        });
        modal.querySelector('#tp-save').onclick = async () => {
            const payload = {
                name: modal.querySelector('#tp-name').value,
                contract_type_id: modal.querySelector('#tp-type').value || null,
                status: modal.querySelector('#tp-status').value,
                description: modal.querySelector('#tp-desc').value,
                content: modal.querySelector('#tp-content').value,
            };
            try {
                if (tpl) await Api.put('/templates/' + tpl.id, payload);
                else await Api.post('/templates', payload);
                closeModal();
                toast('Modèle enregistré.', 'success');
                onDone();
            } catch (err) { toastError(err); }
        };
    },

    clauseModal(clause, onDone) {
        const modal = openModal({
            wide: true,
            title: clause ? 'Modifier la clause' : 'Nouvelle clause',
            body:
                '<div class="form-grid">' +
                '<div class="field"><label>Titre *</label><input id="cl-title" value="' + esc(clause ? clause.title : '') + '"></div>' +
                '<div class="field"><label>Catégorie</label><input id="cl-cat" value="' + esc(clause ? clause.category || '' : '') + '" placeholder="Ex. : résiliation, confidentialité"></div>' +
                '</div>' +
                '<div class="field"><label>Texte de la clause *</label><textarea id="cl-content" style="min-height:180px">' + esc(clause ? clause.content : '') + '</textarea></div>',
            footer: '<button class="btn btn-secondary" data-close>Annuler</button><button class="btn" id="cl-save">Enregistrer</button>',
        });
        modal.querySelector('#cl-save').onclick = async () => {
            const payload = {
                title: modal.querySelector('#cl-title').value,
                category: modal.querySelector('#cl-cat').value,
                content: modal.querySelector('#cl-content').value,
            };
            try {
                if (clause) await Api.put('/clauses/' + clause.id, payload);
                else await Api.post('/clauses', payload);
                closeModal();
                toast('Clause enregistrée.', 'success');
                onDone();
            } catch (err) { toastError(err); }
        };
    },

    // ---------------- Calendrier des échéances ----------------

    calMonth: null,

    async renderCalendar(view) {
        if (!this.calMonth) {
            const now = new Date();
            this.calMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
        }
        view.innerHTML = spinner();
        try {
            const res = await Api.get('/alerts/calendar?month=' + this.calMonth);
            const events = res.data.events || [];
            const [year, month] = this.calMonth.split('-').map(Number);

            const monthName = new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

            let html = '<div class="card"><div class="cal-head">' +
                '<button class="btn btn-secondary btn-sm" id="cal-prev">&laquo;</button>' +
                '<h2 style="margin:0;text-transform:capitalize">' + esc(monthName) + '</h2>' +
                '<button class="btn btn-secondary btn-sm" id="cal-next">&raquo;</button></div>';

            html += '<div class="cal-grid">' +
                ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => '<div class="dow">' + d + '</div>').join('');

            const first = new Date(year, month - 1, 1);
            const startOffset = (first.getDay() + 6) % 7; // lundi = 0
            const daysInMonth = new Date(year, month, 0).getDate();
            const todayStr = new Date().toISOString().slice(0, 10);

            for (let i = 0; i < startOffset; i++) html += '<div class="cal-cell other"></div>';

            for (let day = 1; day <= daysInMonth; day++) {
                const dateStr = this.calMonth + '-' + String(day).padStart(2, '0');
                const dayEvents = events.filter((e) => e.date === dateStr);
                html += '<div class="cal-cell' + (dateStr === todayStr ? ' today' : '') + '">' +
                    '<div class="dnum">' + day + '</div>' +
                    dayEvents.map((e) =>
                        '<span class="cal-ev' + (e.is_overdue ? ' overdue' : '') + '" data-cid="' + e.contract.id + '" ' +
                        'title="' + esc(e.contract.title) + '">' +
                        (e.type === 'renouvellement' ? '🔄 ' : '⏰ ') + esc(e.contract.reference) + '</span>').join('') +
                    '</div>';
            }
            html += '</div>';

            html += '<h3 style="font-size:14px;margin-top:18px">Échéances du mois (' + events.length + ')</h3>';
            html += events.length === 0 ? '<p class="muted">Aucune échéance ce mois-ci.</p>'
                : '<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Type</th><th>Contrat</th><th>Statut</th></tr></thead><tbody>' +
                  events.map((e) => '<tr class="clickable" data-cid="' + e.contract.id + '"><td>' + fmtDate(e.date) +
                      (e.is_overdue ? ' <span class="status st-rejected">dépassée</span>' : '') + '</td>' +
                      '<td>' + esc(e.type) + '</td><td><strong>' + esc(e.contract.reference) + '</strong> — ' + esc(e.contract.title) + '</td>' +
                      '<td>' + statusBadge(e.contract.status) + '</td></tr>').join('') +
                  '</tbody></table></div>';
            html += '</div>';

            view.innerHTML = html;

            const shift = (delta) => {
                let m = month + delta;
                let y = year;
                if (m === 0) { m = 12; y--; }
                if (m === 13) { m = 1; y++; }
                this.calMonth = y + '-' + String(m).padStart(2, '0');
                this.renderCalendar(view);
            };
            view.querySelector('#cal-prev').onclick = () => shift(-1);
            view.querySelector('#cal-next').onclick = () => shift(1);
            view.querySelectorAll('[data-cid]').forEach((el) => {
                el.addEventListener('click', () => { location.hash = '#/contracts/' + el.dataset.cid; });
            });
        } catch (err) {
            view.innerHTML = emptyState(err.message, '⚠️');
        }
    },
};
