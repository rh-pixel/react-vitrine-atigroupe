/* ============================================================
   Client API — JS vanilla (fetch + JWT avec rafraîchissement)
   ============================================================ */
'use strict';

const Api = {
    base: '/api/v1',
    token: localStorage.getItem('basan_token') || null,
    refreshToken: localStorage.getItem('basan_refresh') || null,
    user: JSON.parse(localStorage.getItem('basan_user') || 'null'),

    setSession(data) {
        this.token = data.access_token;
        if (data.refresh_token) this.refreshToken = data.refresh_token;
        if (data.user) this.user = data.user;
        localStorage.setItem('basan_token', this.token);
        if (data.refresh_token) localStorage.setItem('basan_refresh', this.refreshToken);
        if (data.user) localStorage.setItem('basan_user', JSON.stringify(this.user));
    },

    clearSession() {
        this.token = this.refreshToken = this.user = null;
        localStorage.removeItem('basan_token');
        localStorage.removeItem('basan_refresh');
        localStorage.removeItem('basan_user');
    },

    isLogged() { return !!this.token && !!this.user; },

    async request(method, path, body, isRetry) {
        const opts = { method, headers: {} };

        if (this.token) opts.headers.Authorization = 'Bearer ' + this.token;

        if (body instanceof FormData) {
            opts.body = body;
        } else if (body !== undefined && body !== null) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }

        const res = await fetch(this.base + path, opts);

        // Jeton expiré : tentative de rafraîchissement puis rejeu unique.
        if (res.status === 401 && this.refreshToken && !isRetry && path !== '/auth/refresh') {
            const ok = await this.tryRefresh();
            if (ok) return this.request(method, path, body, true);
            this.clearSession();
            window.location.hash = '#/login';
            throw new ApiError('Session expirée, veuillez vous reconnecter.', 401, null);
        }

        let json = null;
        try { json = await res.json(); } catch (e) { /* réponse non JSON */ }

        if (!res.ok) {
            const msg = (json && json.message) || 'Erreur ' + res.status;
            throw new ApiError(msg, res.status, json && json.errors);
        }

        return json;
    },

    async tryRefresh() {
        try {
            const res = await fetch(this.base + '/auth/refresh', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh_token: this.refreshToken }),
            });
            if (!res.ok) return false;
            const json = await res.json();
            this.setSession(json.data);
            return true;
        } catch (e) {
            return false;
        }
    },

    get(path) { return this.request('GET', path); },
    post(path, body) { return this.request('POST', path, body); },
    put(path, body) { return this.request('PUT', path, body); },
    del(path) { return this.request('DELETE', path); },

    /** Téléchargement d'un fichier (export, document contractuel). */
    async download(method, path, body, filename) {
        const opts = { method, headers: { Authorization: 'Bearer ' + this.token } };
        if (body) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }
        const res = await fetch(this.base + path, opts);
        if (!res.ok) {
            let msg = 'Échec du téléchargement (' + res.status + ')';
            try { msg = (await res.json()).message || msg; } catch (e) { /* binaire */ }
            throw new ApiError(msg, res.status, null);
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    },
};

class ApiError extends Error {
    constructor(message, status, errors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}
