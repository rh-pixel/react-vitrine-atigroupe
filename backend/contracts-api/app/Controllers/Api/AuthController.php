<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Libraries\JwtService;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class AuthController extends BaseApiController
{
    /**
     * Inscription libre — le compte reste "pending" jusqu'à validation
     * par un administrateur (cf. cahier des charges §7.2).
     */
    public function register(): ResponseInterface
    {
        $data  = $this->payload();
        $rules = [
            'email'      => 'required|valid_email|max_length[190]',
            'password'   => 'required|min_length[8]',
            'first_name' => 'required|max_length[100]',
            'last_name'  => 'required|max_length[100]',
        ];

        if (! $this->validateData($data, $rules)) {
            return $this->error('Données invalides.', 422, $this->validator->getErrors());
        }

        $users = new UserModel();

        if ($users->findByEmail($data['email']) !== null) {
            return $this->error('Un compte existe déjà avec cet email.', 409);
        }

        $id = $users->insert([
            'email'         => strtolower(trim($data['email'])),
            'password_hash' => password_hash($data['password'], PASSWORD_BCRYPT),
            'first_name'    => $data['first_name'],
            'last_name'     => $data['last_name'],
            'phone'         => $data['phone'] ?? null,
            'job_title'     => $data['job_title'] ?? null,
            'role'          => 'client',
            'status'        => 'pending',
        ]);

        AuditLogger::log((int) $id, 'register', 'user', (int) $id);

        return $this->created(
            ['id' => $id],
            'Compte créé. Il sera actif après validation par un administrateur.'
        );
    }

    public function login(): ResponseInterface
    {
        $data = $this->payload();

        if (empty($data['email']) || empty($data['password'])) {
            return $this->error('Email et mot de passe requis.', 422);
        }

        $users = new UserModel();
        $user  = $users->findByEmail($data['email']);

        if ($user === null || ! password_verify($data['password'], $user['password_hash'])) {
            return $this->error('Identifiants incorrects.', 401);
        }

        if ($user['status'] === 'pending') {
            return $this->error('Compte en attente de validation par un administrateur.', 403);
        }

        if ($user['status'] !== 'active') {
            return $this->error('Compte désactivé. Contactez un administrateur.', 403);
        }

        $users->update($user['id'], ['last_login_at' => date('Y-m-d H:i:s')]);
        AuditLogger::log((int) $user['id'], 'login', 'user', (int) $user['id']);

        $jwt = new JwtService();

        return $this->ok([
            'access_token'  => $jwt->generateAccessToken($user),
            'refresh_token' => $jwt->generateRefreshToken($user),
            'token_type'    => 'Bearer',
            'expires_in'    => $jwt->accessTtl(),
            'user'          => UserModel::publicData($user),
        ], 'Connexion réussie.');
    }

    public function refresh(): ResponseInterface
    {
        $data = $this->payload();

        if (empty($data['refresh_token'])) {
            return $this->error('refresh_token requis.', 422);
        }

        $jwt = new JwtService();

        try {
            $payload = $jwt->decode($data['refresh_token']);
        } catch (\Throwable) {
            return $this->error('Jeton de rafraîchissement invalide ou expiré.', 401);
        }

        if (($payload->type ?? '') !== 'refresh') {
            return $this->error('Type de jeton invalide.', 401);
        }

        $user = (new UserModel())->find((int) $payload->sub);

        if ($user === null || $user['status'] !== 'active') {
            return $this->error('Compte inactif.', 403);
        }

        return $this->ok([
            'access_token' => $jwt->generateAccessToken($user),
            'token_type'   => 'Bearer',
            'expires_in'   => $jwt->accessTtl(),
        ]);
    }

    public function me(): ResponseInterface
    {
        return $this->ok(UserModel::publicData($this->user()));
    }

    public function changePassword(): ResponseInterface
    {
        $data = $this->payload();

        if (empty($data['current_password']) || empty($data['new_password'])) {
            return $this->error('current_password et new_password requis.', 422);
        }

        if (strlen((string) $data['new_password']) < 8) {
            return $this->error('Le nouveau mot de passe doit contenir au moins 8 caractères.', 422);
        }

        $user = $this->user();

        if (! password_verify($data['current_password'], $user['password_hash'])) {
            return $this->error('Mot de passe actuel incorrect.', 401);
        }

        (new UserModel())->update($user['id'], [
            'password_hash' => password_hash($data['new_password'], PASSWORD_BCRYPT),
        ]);

        AuditLogger::log((int) $user['id'], 'change_password', 'user', (int) $user['id']);

        return $this->ok(null, 'Mot de passe mis à jour.');
    }
}
