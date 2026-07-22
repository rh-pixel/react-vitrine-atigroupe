/* ============================================================
   Utilitaires d'interface — JS vanilla (DOM, modales, toasts)
   ============================================================ */
'use strict';

/** Échappe le HTML pour prévenir les injections XSS. */
function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const STATUS_LABELS = {
    draft: 'Brouillon',
    submitted: 'Soumis',
    in_review: 'En analyse juridique',
    pending_validation: 'En attente de validation',
    validated: 'Validé',
    rejected: 'Rejeté',
    active: 'En vigueur',
    expired: 'Échu',
    terminated: 'Clôturé',
    archived: 'Archivé',
    pending: 'En attente',
    disabled: 'Désactivé',
    completed: 'Terminé',
    partial: 'Partiel',
    failed: 'Échoué',
    processing: 'En cours',
    published: 'Publié',
};

const ROLE_LABELS = {
    client: 'Utilisateur',
    n1: 'Supérieur hiérarchique (N+1)',
    juridique: 'Équipe juridique',
    admin: 'Administrateur',
};

function statusBadge(status) {
    return '<span class="status st-' + esc(status) + '">' + esc(STATUS_LABELS[status] || status) + '</span>';
}

function fmtDate(value) {
    if (!value) return '—';
    const d = new Date(String(value).replace(' ', 'T'));
    if (isNaN(d)) return esc(value);
    return d.toLocaleDateString('fr-FR');
}

function fmtDateTime(value) {
    if (!value) return '—';
    const d = new Date(String(value).replace(' ', 'T'));
    if (isNaN(d)) return esc(value);
    return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function fmtMoney(amount, currency) {
    if (amount === null || amount === undefined || amount === '') return '—';
    const n = Number(amount);
    if (isNaN(n)) return esc(amount);
    return n.toLocaleString('fr-FR', { style: 'currency', currency: currency || 'EUR' });
}

/** Affiche un toast éphémère. */
function toast(message, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'err' : type === 'success' ? 'ok' : '');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), 4200);
}

function toastError(err) {
    let msg = err && err.message ? err.message : 'Une erreur est survenue.';
    if (err && err.errors && typeof err.errors === 'object') {
        msg += ' ' + Object.values(err.errors).join(' ');
    }
    toast(msg, 'error');
}

/**
 * Ouvre une modale. Renvoie l'élément .modal ; fermer avec closeModal().
 * options : { title, body (html), footer (html), wide (bool) }
 */
function openModal(options) {
    const root = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML =
        '<div class="modal' + (options.wide ? ' wide' : '') + '">' +
        '  <div class="modal-head"><h3>' + esc(options.title || '') + '</h3>' +
        '    <button class="btn-ghost" data-close title="Fermer">&#10005;</button></div>' +
        '  <div class="modal-body">' + (options.body || '') + '</div>' +
        (options.footer ? '<div class="modal-foot">' + options.footer + '</div>' : '') +
        '</div>';
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('[data-close]')) closeModal();
    });
    root.appendChild(backdrop);
    return backdrop.querySelector('.modal');
}

function closeModal() {
    const root = document.getElementById('modal-root');
    root.innerHTML = '';
}

/** Modale de confirmation ; onConfirm est appelé si l'utilisateur valide. */
function confirmDialog(message, onConfirm, danger) {
    const modal = openModal({
        title: 'Confirmation',
        body: '<p>' + esc(message) + '</p>',
        footer:
            '<button class="btn btn-secondary" data-close>Annuler</button>' +
            '<button class="btn ' + (danger ? 'btn-danger' : '') + '" id="cf-ok">Confirmer</button>',
    });
    modal.querySelector('#cf-ok').addEventListener('click', async () => {
        closeModal();
        await onConfirm();
    });
}

/** Rendu d'un état vide. */
function emptyState(message, icon) {
    return '<div class="empty"><div class="big">' + (icon || '📄') + '</div>' + esc(message) + '</div>';
}

function spinner() { return '<div class="spinner"></div>'; }

/** Barre de pagination simple. */
function paginationBar(pg, hashBase) {
    if (!pg || pg.total_pages <= 1) return '';
    let html = '<div class="pagination">Page ' + pg.page + ' / ' + pg.total_pages + ' (' + pg.total + ' éléments)';
    if (pg.page > 1) html += ' <button class="btn btn-secondary btn-sm" data-page="' + (pg.page - 1) + '">&laquo; Précédent</button>';
    if (pg.page < pg.total_pages) html += ' <button class="btn btn-secondary btn-sm" data-page="' + (pg.page + 1) + '">Suivant &raquo;</button>';
    return html + '</div>';
}

/** Sérialise les champs d'un conteneur en objet {name: value}. */
function formData(container) {
    const data = {};
    container.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
        if (el.type === 'checkbox') data[el.name] = el.checked;
        else if (el.value !== '') data[el.name] = el.value;
    });
    return data;
}

/** Options <select> à partir d'une liste. */
function selectOptions(items, valueKey, labelKey, selected, emptyLabel) {
    let html = emptyLabel !== undefined ? '<option value="">' + esc(emptyLabel) + '</option>' : '';
    (items || []).forEach((item) => {
        const val = item[valueKey];
        html += '<option value="' + esc(val) + '"' + (String(selected) === String(val) ? ' selected' : '') + '>' +
            esc(item[labelKey]) + '</option>';
    });
    return html;
}
