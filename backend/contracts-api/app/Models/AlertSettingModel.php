<?php

namespace App\Models;

use CodeIgniter\Model;

class AlertSettingModel extends Model
{
    protected $table         = 'alert_settings';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = ['contract_type_id', 'days_before', 'channels', 'is_active'];
    protected $useTimestamps = true;
}
