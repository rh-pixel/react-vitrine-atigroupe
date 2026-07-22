<?php

namespace App\Controllers\Api;

use CodeIgniter\Controller;
use CodeIgniter\API\ResponseTrait;
use CodeIgniter\HTTP\ResponseInterface;

class BaseApiController extends Controller
{
    use ResponseTrait;

    /**
     * Utilisateur authentifié (attaché par JwtAuthFilter).
     */
    protected function user(): array
    {
        return service('request')->user;
    }

    protected function ok(mixed $data = null, string $message = 'OK', int $status = 200): ResponseInterface
    {
        return $this->respond([
            'status'  => 'success',
            'message' => $message,
            'data'    => $data,
        ], $status);
    }

    protected function created(mixed $data = null, string $message = 'Créé avec succès.'): ResponseInterface
    {
        return $this->ok($data, $message, 201);
    }

    protected function error(string $message, int $status = 400, mixed $errors = null): ResponseInterface
    {
        return $this->respond([
            'status'  => 'error',
            'message' => $message,
            'errors'  => $errors,
        ], $status);
    }

    /**
     * Corps JSON de la requête sous forme de tableau.
     */
    protected function payload(): array
    {
        $body = $this->request->getJSON(true);

        return is_array($body) ? $body : (array) $this->request->getPost();
    }

    /**
     * Pagination standard : ?page=1&per_page=20
     *
     * @return array{page: int, perPage: int, offset: int}
     */
    protected function pagination(): array
    {
        $page    = max(1, (int) $this->request->getGet('page'));
        $perPage = (int) ($this->request->getGet('per_page') ?? 20);
        $perPage = min(max($perPage, 1), 100);

        return ['page' => $page, 'perPage' => $perPage, 'offset' => ($page - 1) * $perPage];
    }

    /**
     * Enveloppe de réponse paginée.
     */
    protected function paginated(array $items, int $total, int $page, int $perPage): ResponseInterface
    {
        return $this->ok([
            'items'      => $items,
            'pagination' => [
                'page'        => $page,
                'per_page'    => $perPage,
                'total'       => $total,
                'total_pages' => (int) ceil($total / $perPage),
            ],
        ]);
    }
}
