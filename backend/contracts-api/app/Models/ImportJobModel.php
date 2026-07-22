<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Jobs d'import massif — la table est alimentée par le microservice
 * de traitement de données (FastAPI) ; l'API principale la consulte.
 */
class ImportJobModel extends Model
{
    protected $table         = 'import_jobs';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'job_type', 'file_name', 'status', 'total_rows', 'processed_rows',
        'error_rows', 'errors', 'result', 'created_by', 'finished_at',
    ];
    protected $useTimestamps = true;
}
