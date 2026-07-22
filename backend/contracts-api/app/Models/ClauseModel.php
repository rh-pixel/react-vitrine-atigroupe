<?php

namespace App\Models;

use CodeIgniter\Model;

class ClauseModel extends Model
{
    protected $table         = 'clauses';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = ['title', 'category', 'content', 'status', 'created_by'];
    protected $useTimestamps = true;
}
