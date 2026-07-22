<?php

namespace App\Models;

use CodeIgniter\Model;

class ContractVersionModel extends Model
{
    protected $table         = 'contract_versions';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'contract_id', 'version_number', 'content', 'file_path',
        'change_summary', 'created_by',
    ];
    protected $useTimestamps  = true;
    protected $updatedField   = '';
}
