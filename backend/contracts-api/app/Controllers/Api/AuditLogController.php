<?php

namespace App\Controllers\Api;

use App\Models\AuditLogModel;
use CodeIgniter\HTTP\ResponseInterface;

class AuditLogController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        ['page' => $page, 'perPage' => $perPage, 'offset' => $offset] = $this->pagination();

        $builder = (new AuditLogModel())->builder();

        if ($userId = $this->request->getGet('user_id')) {
            $builder->where('user_id', (int) $userId);
        }
        if ($action = $this->request->getGet('action')) {
            $builder->where('action', $action);
        }
        if ($resource = $this->request->getGet('resource_type')) {
            $builder->where('resource_type', $resource);
        }
        if ($from = $this->request->getGet('from')) {
            $builder->where('created_at >=', $from);
        }
        if ($to = $this->request->getGet('to')) {
            $builder->where('created_at <=', $to);
        }

        $total = $builder->countAllResults(false);
        $items = $builder->orderBy('created_at', 'DESC')->get($perPage, $offset)->getResultArray();

        return $this->paginated($items, $total, $page, $perPage);
    }
}
