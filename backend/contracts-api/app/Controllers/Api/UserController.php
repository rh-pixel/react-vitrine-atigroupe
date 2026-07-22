<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\NotificationModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class UserController extends BaseApiController
{
    private UserModel $users;

    public function __construct()
    {
        $this->users = new UserModel();
    }

    public function index(): ResponseInterface
    {
        ['page' => $page, 'perPage' => $perPage, 'offset' => $offset] = $this->pagination();

        $builder = $this->users->builder();

        if ($role = $this->request->getGet('role')) {
            $builder->where('role', $role);
        }
        if ($status = $this->request->getGet('status')) {
            $builder->where('status', $status);
        }
        if ($q = $this->request->getGet('q')) {
            $builder->groupStart()
                ->like('email', (string) $q, 'both', null, true)
                ->orLike('first_name', (string) $q, 'both', null, true)
                ->orLike('last_name', (string) $q, 'both', null, true)
                ->groupEnd();
        }

        $total = $builder->countAllResults(false);
        $items = array_map(
            [UserModel::class, 'publicData'],
            $builder->orderBy('created_at', 'DESC')->get($perPage, $offset)->getResultArray()
        );

        return $this->paginated($items, $total, $page, $perPage);
    }

    public function pending(): ResponseInterface
    {
        return $this->ok(array_map(
            [UserModel::class, 'publicData'],
            $this->users->where('status', 'pending')->orderBy('created_at', 'ASC')->findAll()
        ));
    }

    public function show(int $id): ResponseInterface
    {
        $user = $this->users->find($id);

        return $user === null
            ? $this->error('Utilisateur introuvable.', 404)
            : $this->ok(UserModel::publicData($user));
    }

    /**
     * Création directe d'un compte par un administrateur (compte actif).
     */
    public function create(): ResponseInterface
    {
        $data  = $this->payload();
        $rules = [
            'email'      => 'required|valid_email|max_length[190]',
            'password'   => 'required|min_length[8]',
            'first_name' => 'required|max_length[100]',
            'last_name'  => 'required|max_length[100]',
            'role'       => 'required|in_list[' . implode(',', UserModel::ROLES) . ']',
        ];

        if (! $this->validateData($data, $rules)) {
            return $this->error('Données invalides.', 422, $this->validator->getErrors());
        }

        if ($this->users->findByEmail($data['email']) !== null) {
            return $this->error('Un compte existe déjà avec cet email.', 409);
        }

        $id = $this->users->insert([
            'email'         => strtolower(trim($data['email'])),
            'password_hash' => password_hash($data['password'], PASSWORD_BCRYPT),
            'first_name'    => $data['first_name'],
            'last_name'     => $data['last_name'],
            'role'          => $data['role'],
            'manager_id'    => $data['manager_id'] ?? null,
            'entity_id'     => $data['entity_id'] ?? null,
            'status'        => 'active',
        ]);

        AuditLogger::log((int) $this->user()['id'], 'create', 'user', (int) $id);

        return $this->created(UserModel::publicData($this->users->find($id)));
    }

    public function update(int $id): ResponseInterface
    {
        if ($this->users->find($id) === null) {
            return $this->error('Utilisateur introuvable.', 404);
        }

        $data    = $this->payload();
        $updates = array_intersect_key($data, array_flip([
            'first_name', 'last_name', 'role', 'manager_id', 'entity_id', 'phone', 'job_title',
        ]));

        if (isset($updates['role']) && ! in_array($updates['role'], UserModel::ROLES, true)) {
            return $this->error('Rôle invalide.', 422);
        }

        if (isset($updates['manager_id']) && (int) $updates['manager_id'] === $id) {
            return $this->error('Un utilisateur ne peut pas être son propre supérieur.', 422);
        }

        if ($updates === []) {
            return $this->error('Aucun champ modifiable fourni.', 422);
        }

        $this->users->update($id, $updates);
        AuditLogger::log((int) $this->user()['id'], 'update', 'user', $id, ['fields' => array_keys($updates)]);

        return $this->ok(UserModel::publicData($this->users->find($id)), 'Utilisateur mis à jour.');
    }

    /**
     * Validation administrative d'un compte en attente (cf. §7.2).
     */
    public function activate(int $id): ResponseInterface
    {
        $user = $this->users->find($id);

        if ($user === null) {
            return $this->error('Utilisateur introuvable.', 404);
        }

        $data    = $this->payload();
        $updates = ['status' => 'active'];

        if (isset($data['role']) && in_array($data['role'], UserModel::ROLES, true)) {
            $updates['role'] = $data['role'];
        }
        if (array_key_exists('manager_id', $data)) {
            $updates['manager_id'] = $data['manager_id'];
        }
        if (array_key_exists('entity_id', $data)) {
            $updates['entity_id'] = $data['entity_id'];
        }

        $this->users->update($id, $updates);

        (new NotificationModel())->notify(
            $id,
            'Compte activé',
            'Votre compte a été validé par un administrateur. Vous pouvez maintenant accéder à la plateforme.',
            'success'
        );

        AuditLogger::log((int) $this->user()['id'], 'activate', 'user', $id);

        return $this->ok(UserModel::publicData($this->users->find($id)), 'Compte activé.');
    }

    public function deactivate(int $id): ResponseInterface
    {
        if ($this->users->find($id) === null) {
            return $this->error('Utilisateur introuvable.', 404);
        }

        if ($id === (int) $this->user()['id']) {
            return $this->error('Impossible de désactiver son propre compte.', 409);
        }

        $this->users->update($id, ['status' => 'disabled']);
        AuditLogger::log((int) $this->user()['id'], 'deactivate', 'user', $id);

        return $this->ok(null, 'Compte désactivé.');
    }
}
