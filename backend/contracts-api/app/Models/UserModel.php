<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table         = 'users';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'email', 'password_hash', 'first_name', 'last_name', 'role',
        'manager_id', 'entity_id', 'status', 'phone', 'job_title', 'last_login_at',
    ];
    protected $useTimestamps = true;

    public const ROLES    = ['client', 'n1', 'juridique', 'admin'];
    public const STATUSES = ['pending', 'active', 'disabled'];

    public function findByEmail(string $email): ?array
    {
        return $this->where('email', strtolower(trim($email)))->first();
    }

    /**
     * Représentation publique (sans hash de mot de passe).
     */
    public static function publicData(array $user): array
    {
        unset($user['password_hash']);

        return $user;
    }
}
