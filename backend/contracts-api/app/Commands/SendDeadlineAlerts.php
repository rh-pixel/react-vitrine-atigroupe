<?php

namespace App\Commands;

use App\Models\AlertSettingModel;
use App\Models\ContractModel;
use App\Models\NotificationModel;
use App\Models\UserModel;
use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

/**
 * Alerte automatique sur les échéances contractuelles (J-90 … J-7).
 *
 * À planifier quotidiennement (cron) :
 *   php spark alerts:deadlines
 */
class SendDeadlineAlerts extends BaseCommand
{
    protected $group       = 'basan';
    protected $name        = 'alerts:deadlines';
    protected $description = 'Génère les alertes d\'échéance (notification in-app + email) selon les paliers configurés.';

    public function run(array $params): void
    {
        $settings = (new AlertSettingModel())->where('is_active', true)->findAll();

        if ($settings === []) {
            CLI::write('Aucun paramètre d\'alerte actif.', 'yellow');

            return;
        }

        $contracts     = new ContractModel();
        $notifications = new NotificationModel();
        $users         = new UserModel();
        $today         = date('Y-m-d');
        $sent          = 0;

        foreach ($settings as $setting) {
            $thresholds = json_decode((string) $setting['days_before'], true) ?: [];

            foreach ($thresholds as $days) {
                $targetDate = date('Y-m-d', strtotime("+{$days} days"));

                $builder = $contracts->builder()
                    ->whereNotIn('status', ['archived', 'terminated', 'draft'])
                    ->where('end_date', $targetDate);

                if ($setting['contract_type_id'] !== null) {
                    $builder->where('contract_type_id', (int) $setting['contract_type_id']);
                }

                foreach ($builder->get()->getResultArray() as $contract) {
                    $recipients = [(int) $contract['owner_id']];

                    foreach ($users->where('role', 'juridique')->where('status', 'active')->findAll() as $legal) {
                        $recipients[] = (int) $legal['id'];
                    }

                    foreach (array_unique($recipients) as $userId) {
                        $notifications->notify(
                            $userId,
                            sprintf('Échéance J-%d', $days),
                            sprintf(
                                'Le contrat %s (« %s ») arrive à échéance le %s.',
                                $contract['reference'],
                                $contract['title'],
                                $contract['end_date']
                            ),
                            'warning',
                            (int) $contract['id']
                        );

                        $this->sendEmail($users, $userId, $contract, $days);
                        $sent++;
                    }
                }
            }
        }

        // Bascule automatique des contrats échus.
        $contracts->builder()
            ->whereIn('status', ['validated', 'active'])
            ->where('end_date <', $today)
            ->update(['status' => 'expired']);

        CLI::write(sprintf('%d alerte(s) générée(s).', $sent), 'green');
    }

    private function sendEmail(UserModel $users, int $userId, array $contract, int $days): void
    {
        $user = $users->find($userId);

        if ($user === null || env('email.SMTPHost') === null) {
            return; // SMTP non configuré : notification in-app uniquement.
        }

        try {
            $email = service('email');
            $email->setTo($user['email']);
            $email->setSubject(sprintf('[BASAN Contrats] Échéance J-%d — %s', $days, $contract['reference']));
            $email->setMessage(sprintf(
                "Bonjour %s,\n\nLe contrat %s (« %s ») arrive à échéance le %s.\n\nMerci de prendre les dispositions nécessaires (renouvellement ou résiliation).\n\n— Plateforme de gestion des contrats BASAN",
                $user['first_name'],
                $contract['reference'],
                $contract['title'],
                $contract['end_date']
            ));
            $email->send();
        } catch (\Throwable $e) {
            log_message('error', 'Envoi email alerte échoué : {message}', ['message' => $e->getMessage()]);
        }
    }
}
