<?php

namespace App\Libraries;

use App\Models\ContractModel;
use App\Models\ContractValidationModel;
use App\Models\NotificationModel;
use App\Models\UserModel;
use App\Models\WorkflowModel;
use App\Models\WorkflowStepModel;

/**
 * Moteur de workflow de validation des contrats.
 *
 * Au moment de la soumission, le workflow applicable est résolu
 * (type de contrat / entité) et une ligne de validation est créée
 * pour chaque étape. Les étapes sont traitées dans l'ordre ;
 * l'approbation de la dernière étape valide le contrat.
 */
class WorkflowEngine
{
    private ContractModel $contracts;
    private ContractValidationModel $validations;
    private NotificationModel $notifications;

    public function __construct()
    {
        $this->contracts     = new ContractModel();
        $this->validations   = new ContractValidationModel();
        $this->notifications = new NotificationModel();
    }

    /**
     * Démarre le circuit de validation d'un contrat soumis.
     */
    public function start(array $contract): array
    {
        $workflow = (new WorkflowModel())->resolveForContract($contract);

        if ($workflow === null) {
            // Aucun workflow défini : passage direct en revue juridique.
            $this->contracts->update($contract['id'], ['status' => 'in_review']);

            return ['workflow' => null, 'steps' => []];
        }

        $steps = (new WorkflowStepModel())
            ->where('workflow_id', $workflow['id'])
            ->orderBy('step_order', 'ASC')
            ->findAll();

        foreach ($steps as $step) {
            $this->validations->insert([
                'contract_id'      => $contract['id'],
                'workflow_step_id' => $step['id'],
                'step_order'       => $step['step_order'],
                'approver_role'    => $step['approver_role'],
                'validator_id'     => $step['approver_id'],
                'status'           => 'pending',
            ]);
        }

        $this->contracts->update($contract['id'], [
            'status'      => 'pending_validation',
            'workflow_id' => $workflow['id'],
        ]);

        $this->notifyCurrentApprovers($contract);

        return ['workflow' => $workflow, 'steps' => $steps];
    }

    /**
     * Étape courante (plus petite étape encore en attente).
     */
    public function currentStep(int $contractId): ?array
    {
        return $this->validations
            ->where('contract_id', $contractId)
            ->where('status', 'pending')
            ->orderBy('step_order', 'ASC')
            ->first();
    }

    /**
     * L'utilisateur est-il habilité à traiter l'étape courante ?
     */
    public function canAct(array $user, array $contract, array $step): bool
    {
        if ($step['validator_id'] !== null && (int) $step['validator_id'] === (int) $user['id']) {
            return true;
        }

        if ($step['approver_role'] === 'n1') {
            $owner = (new UserModel())->find((int) $contract['owner_id']);

            return $owner !== null && (int) ($owner['manager_id'] ?? 0) === (int) $user['id'];
        }

        return $step['approver_role'] === $user['role'] || $user['role'] === 'admin';
    }

    /**
     * Approbation de l'étape courante ; renvoie le nouveau statut du contrat.
     */
    public function approve(array $user, array $contract, array $step, ?string $comment): string
    {
        $this->validations->update($step['id'], [
            'status'       => 'approved',
            'validator_id' => $user['id'],
            'comment'      => $comment,
            'acted_at'     => date('Y-m-d H:i:s'),
        ]);

        $next = $this->currentStep((int) $contract['id']);

        if ($next === null) {
            $this->contracts->update($contract['id'], ['status' => 'validated']);
            $this->notifications->notify(
                (int) $contract['owner_id'],
                'Contrat validé',
                sprintf('Le contrat %s a été validé.', $contract['reference']),
                'success',
                (int) $contract['id']
            );

            return 'validated';
        }

        $this->notifyCurrentApprovers($contract);

        return 'pending_validation';
    }

    /**
     * Rejet ou demande de modifications ; le contrat repart en brouillon
     * en cas de demande de modifications.
     */
    public function reject(array $user, array $contract, array $step, ?string $comment, bool $requestChanges = false): string
    {
        $this->validations->update($step['id'], [
            'status'       => $requestChanges ? 'changes_requested' : 'rejected',
            'validator_id' => $user['id'],
            'comment'      => $comment,
            'acted_at'     => date('Y-m-d H:i:s'),
        ]);

        $newStatus = $requestChanges ? 'draft' : 'rejected';
        $this->contracts->update($contract['id'], ['status' => $newStatus]);

        $this->notifications->notify(
            (int) $contract['owner_id'],
            $requestChanges ? 'Modifications demandées' : 'Contrat rejeté',
            sprintf(
                'Le contrat %s a été %s%s',
                $contract['reference'],
                $requestChanges ? 'renvoyé pour modifications.' : 'rejeté.',
                $comment !== null && $comment !== '' ? ' Motif : ' . $comment : ''
            ),
            $requestChanges ? 'warning' : 'error',
            (int) $contract['id']
        );

        return $newStatus;
    }

    /**
     * Notifie les approbateurs de l'étape courante.
     */
    private function notifyCurrentApprovers(array $contract): void
    {
        $step = $this->currentStep((int) $contract['id']);

        if ($step === null) {
            return;
        }

        $users = new UserModel();

        if ($step['validator_id'] !== null) {
            $approvers = array_filter([$users->find((int) $step['validator_id'])]);
        } elseif ($step['approver_role'] === 'n1') {
            $owner     = $users->find((int) $contract['owner_id']);
            $approvers = ($owner !== null && $owner['manager_id'] !== null)
                ? array_filter([$users->find((int) $owner['manager_id'])])
                : [];
        } else {
            $approvers = $users->where('role', $step['approver_role'])
                ->where('status', 'active')
                ->findAll();
        }

        foreach ($approvers as $approver) {
            $this->notifications->notify(
                (int) $approver['id'],
                'Contrat à valider',
                sprintf('Le contrat %s attend votre validation.', $contract['reference']),
                'info',
                (int) $contract['id']
            );
        }
    }
}
