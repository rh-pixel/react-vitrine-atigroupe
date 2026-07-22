<?php

namespace App\Models;

use CodeIgniter\Model;

class ContractTypeModel extends Model
{
    protected $table         = 'contract_types';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = ['name', 'code', 'is_active'];
    protected $useTimestamps = true;
}
