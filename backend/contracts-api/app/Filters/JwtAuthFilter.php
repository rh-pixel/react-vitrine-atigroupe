<?php

namespace App\Filters;

use App\Libraries\JwtService;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

/**
 * Vérifie le jeton JWT (header Authorization: Bearer <token>)
 * et attache l'utilisateur courant à la requête.
 */
class JwtAuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $header = $request->getHeaderLine('Authorization');

        if (! preg_match('/^Bearer\s+(\S+)$/i', $header, $matches)) {
            return $this->unauthorized('Jeton d\'authentification manquant.');
        }

        try {
            $payload = (new JwtService())->decode($matches[1]);
        } catch (\Throwable $e) {
            return $this->unauthorized('Jeton invalide ou expiré.');
        }

        if (($payload->type ?? '') !== 'access') {
            return $this->unauthorized('Type de jeton invalide.');
        }

        $user = model('UserModel')->find((int) $payload->sub);

        if ($user === null || $user['status'] !== 'active') {
            return $this->unauthorized('Compte inexistant, en attente de validation ou désactivé.');
        }

        // Partage l'utilisateur courant avec le reste de l'application.
        service('request')->user = $user;

        return $request;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return $response;
    }

    private function unauthorized(string $message): ResponseInterface
    {
        return Services::response()
            ->setStatusCode(401)
            ->setJSON(['status' => 'error', 'message' => $message]);
    }
}
