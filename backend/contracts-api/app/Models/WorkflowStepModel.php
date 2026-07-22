<?php

namespace App\Models;

use CodeIgniter\Model;

class WorkflowStepModel extends Model
{
    protected $table         = 'workflow_steps';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = ['workflow_id', 'step_order', 'name', 'approver_role', 'approver_id'];
    protected $useTimestamps = true;
    protected $updatedField  = '';
}
