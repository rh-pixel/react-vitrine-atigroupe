<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

/**
 * Contrôle d'accès basé sur les rôles (RBAC).
 * Usage dans les routes : ['filter' => 'role:admin,juridique']
 */
class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $user = service('request')->user ?? null;

        if ($user === null) {
            return Services::response()
                ->setStatusCode(401)
                ->setJSON(['status' => 'error', 'message' => 'Authentification requise.']);
        }

        $allowed = $arguments ?? [];

        if ($allowed !== [] && ! in_array($user['role'], $allowed, true)) {
            return Services::response()
                ->setStatusCode(403)
                ->setJSON(['status' => 'error', 'message' => 'Accès refusé : droits insuffisants.']);
        }

        return $request;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return $response;
    }
}
