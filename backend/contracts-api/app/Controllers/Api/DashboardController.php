<?php

namespace App\Controllers\Api;

use App\Models\ContractModel;
use App\Models\ContractValidationModel;
use App\Models\TemplateModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class DashboardController extends BaseApiController
{
    /**
     * Tableau de bord adapté au rôle de l'utilisateur connecté.
     */
    public function index(): ResponseInterface
    {
        $user      = $this->user();
        $contracts = new ContractModel();

        $countByStatus = static function ($builder): array {
            $rows = $builder->select('status, COUNT(*) AS total')->groupBy('status')->get()->getResultArray();

            return array_combine(array_column($rows, 'status'), array_map('intval', array_column($rows, 'total')));
        };

        $data = [
            'by_status' => $countByStatus($contracts->scopeForUser($user)),
            'deadlines_30_days' => $contracts->scopeForUser($user)
                ->whereNotIn('status', ['archived', 'terminated'])
                ->where('end_date IS NOT NULL')
                ->where('end_date >=', date('Y-m-d'))
                ->where('end_date <=', date('Y-m-d', strtotime('+30 days')))
                ->countAllResults(),
        ];

        if ($user['role'] === 'juridique' || $user['role'] === 'admin') {
            $data['incoming_requests'] = $contracts->where('status', 'submitted')->countAllResults();
            $data['in_review']         = $contracts->where('status', 'in_review')->countAllResults();
            $data['pending_validation'] = $contracts->where('status', 'pending_validation')->countAllResults();
        }

        if ($user['role'] === 'admin') {
            $users = new UserModel();
            $data['users'] = [
                'active'  => $users->where('status', 'active')->countAllResults(),
                'pending' => $users->where('status', 'pending')->countAllResults(),
            ];
            $data['templates'] = (new TemplateModel())->where('status', 'published')->countAllResults();
        }

        return $this->ok($data);
    }

    /**
     * Statistiques analytiques (volumes, taux de validation, délais moyens).
     */
    public function analytics(): ResponseInterface
    {
        $db = db_connect();

        $volumesByMonth = $db->table('contracts')
            ->select("TO_CHAR(created_at, 'YYYY-MM') AS month, COUNT(*) AS total")
            ->where('created_at >=', date('Y-m-d', strtotime('-12 months')))
            ->groupBy('month')
            ->orderBy('month', 'ASC')
            ->get()
            ->getResultArray();

        $byType = $db->table('contracts c')
            ->select('ct.name AS contract_type, COUNT(*) AS total')
            ->join('contract_types ct', 'ct.id = c.contract_type_id', 'left')
            ->groupBy('ct.name')
            ->get()
            ->getResultArray();

        $byEntity = $db->table('contracts c')
            ->select('e.name AS entity, COUNT(*) AS total')
            ->join('entities e', 'e.id = c.entity_id', 'left')
            ->groupBy('e.name')
            ->get()
            ->getResultArray();

        $validations = new ContractValidationModel();
        $decided     = $validations->whereIn('status', ['approved', 'rejected'])->countAllResults();
        $approved    = $validations->where('status', 'approved')->countAllResults();

        $avgDelay = $db->table('contract_validations')
            ->select('AVG(EXTRACT(EPOCH FROM (acted_at - created_at)) / 86400) AS avg_days')
            ->where('acted_at IS NOT NULL')
            ->get()
            ->getRowArray();

        return $this->ok([
            'volumes_by_month'        => $volumesByMonth,
            'by_contract_type'        => $byType,
            'by_entity'               => $byEntity,
            'validation_rate'         => $decided > 0 ? round($approved / $decided * 100, 1) : null,
            'avg_validation_days'     => isset($avgDelay['avg_days']) ? round((float) $avgDelay['avg_days'], 1) : null,
        ]);
    }
}
