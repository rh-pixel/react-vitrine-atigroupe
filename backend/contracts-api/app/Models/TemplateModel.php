<?php

namespace App\Models;

use CodeIgniter\Model;

class TemplateModel extends Model
{
    protected $table         = 'templates';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'name', 'description', 'contract_type_id', 'content',
        'variables', 'status', 'created_by',
    ];
    protected $useTimestamps = true;

    public const STATUSES = ['draft', 'published', 'archived'];
}
