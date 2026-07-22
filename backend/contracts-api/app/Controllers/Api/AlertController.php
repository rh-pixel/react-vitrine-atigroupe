<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\AlertSettingModel;
use App\Models\ContractModel;
use CodeIgniter\HTTP\ResponseInterface;

class AlertController extends BaseApiController
{
    /**
     * Vue calendaire des échéances : ?month=2026-08
     */
    public function calendar(): ResponseInterface
    {
        $month = (string) ($this->request->getGet('month') ?? date('Y-m'));

        if (! preg_match('/^\d{4}-\d{2}$/', $month)) {
            return $this->error('Format attendu : YYYY-MM.', 422);
        }

        $start = $month . '-01';
        $end   = date('Y-m-t', strtotime($start));

        $contracts = (new ContractModel())->scopeForUser($this->user())
            ->whereNotIn('status', ['archived', 'terminated'])
            ->groupStart()
                ->groupStart()->where('end_date >=', $start)->where('end_date <=', $end)->groupEnd()
                ->orGroupStart()->where('renewal_date >=', $start)->where('renewal_date <=', $end)->groupEnd()
            ->groupEnd()
            ->get()
            ->getResultArray();

        $events = [];

        foreach ($contracts as $contract) {
            foreach (['end_date' => 'expiration', 'renewal_date' => 'renouvellement'] as $field => $type) {
                if (! empty($contract[$field]) && $contract[$field] >= $start && $contract[$field] <= $end) {
                    $events[] = [
                        'date'      => $contract[$field],
                        'type'      => $type,
                        'contract'  => [
                            'id'        => $contract['id'],
                            'reference' => $contract['reference'],
                            'title'     => $contract['title'],
                            'status'    => $contract['status'],
                        ],
                        'is_overdue' => $contract[$field] < date('Y-m-d'),
                    ];
                }
            }
        }

        usort($events, static fn (array $a, array $b): int => strcmp($a['date'], $b['date']));

        return $this->ok(['month' => $month, 'events' => $events]);
    }

    /**
     * Échéances proches selon les paliers configurés (J-90 … J-7).
     */
    public function upcoming(): ResponseInterface
    {
        $settings   = (new AlertSettingModel())->where('is_active', true)->findAll();
        $thresholds = [];

        foreach ($settings as $setting) {
            $days = json_decode((string) $setting['days_before'], true) ?: [];
            $thresholds = array_merge($thresholds, $days);
        }

        $thresholds = $thresholds === [] ? [90, 60, 30, 15, 7] : array_values(array_unique($thresholds));
        $maxDays    = max($thresholds);

        $contracts = (new ContractModel())->scopeForUser($this->user())
            ->whereNotIn('status', ['archived', 'terminated'])
            ->where('end_date IS NOT NULL')
            ->where('end_date >=', date('Y-m-d'))
            ->where('end_date <=', date('Y-m-d', strtotime("+{$maxDays} days")))
            ->orderBy('end_date', 'ASC')
            ->get()
            ->getResultArray();

        $result = [];

        foreach ($contracts as $contract) {
            $daysLeft = (int) floor((strtotime($contract['end_date']) - strtotime(date('Y-m-d'))) / 86400);
            $matching = array_values(array_filter($thresholds, static fn (int $t): bool => $daysLeft <= $t));

            $result[] = [
                'contract'  => $contract,
                'days_left' => $daysLeft,
                'level'     => $matching === [] ? null : min($matching),
            ];
        }

        return $this->ok($result);
    }

    public function settings(): ResponseInterface
    {
        return $this->ok((new AlertSettingModel())->findAll());
    }

    /**
     * Paramétrage des paliers d'alerte.
     * Body : { "settings": [ { "contract_type_id": null, "days_before": [90,60,30,15,7], "is_active": true } ] }
     */
    public function updateSettings(): ResponseInterface
    {
        $data = $this->payload();

        if (empty($data['settings']) || ! is_array($data['settings'])) {
            return $this->error('settings requis (liste).', 422);
        }

        $model = new AlertSettingModel();

        foreach ($data['settings'] as $setting) {
            $row = [
                'contract_type_id' => $setting['contract_type_id'] ?? null,
                'days_before'      => json_encode(array_map('intval', $setting['days_before'] ?? [90, 60, 30, 15, 7])),
                'channels'         => json_encode($setting['channels'] ?? ['email', 'in_app']),
                'is_active'        => (bool) ($setting['is_active'] ?? true),
            ];

            $existing = $model->where('contract_type_id', $row['contract_type_id'])->first();

            $existing === null ? $model->insert($row) : $model->update($existing['id'], $row);
        }

        AuditLogger::log((int) $this->user()['id'], 'update', 'alert_settings');

        return $this->ok($model->findAll(), 'Paramètres d\'alerte mis à jour.');
    }
}
