<?php

namespace App\Models;

use CodeIgniter\Model;

class ContractValidationModel extends Model
{
    protected $table         = 'contract_validations';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'contract_id', 'workflow_step_id', 'step_order', 'approver_role',
        'validator_id', 'status', 'comment', 'acted_at',
    ];
    protected $useTimestamps = true;

    public const STATUSES = ['pending', 'approved', 'rejected', 'changes_requested', 'skipped'];
}
