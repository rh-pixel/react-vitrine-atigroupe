<?php

namespace App\Models;

use CodeIgniter\Model;

class AuditLogModel extends Model
{
    protected $table         = 'audit_logs';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'user_id', 'action', 'resource_type', 'resource_id', 'details', 'ip_address',
    ];
    protected $useTimestamps = true;
    protected $updatedField  = '';
}
