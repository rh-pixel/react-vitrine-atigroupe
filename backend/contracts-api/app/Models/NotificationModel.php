<?php

namespace App\Models;

use CodeIgniter\Model;

class NotificationModel extends Model
{
    protected $table         = 'notifications';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'user_id', 'title', 'message', 'type', 'is_read', 'contract_id',
    ];
    protected $useTimestamps = true;
    protected $updatedField  = '';

    public function notify(int $userId, string $title, string $message, string $type = 'info', ?int $contractId = null): void
    {
        $this->insert([
            'user_id'     => $userId,
            'title'       => $title,
            'message'     => $message,
            'type'        => $type,
            'contract_id' => $contractId,
            'is_read'     => false,
        ]);
    }
}
