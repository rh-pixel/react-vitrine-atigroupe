<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Libraries\WorkflowEngine;
use App\Models\ContractModel;
use App\Models\ContractValidationModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class ValidationController extends BaseApiController
{
    private ContractModel $contracts;
    private WorkflowEngine $engine;

    public function __construct()
    {
        $this->contracts = new ContractModel();
        $this->engine    = new WorkflowEngine();
    }

    /**
     * Contrats en attente de validation par l'utilisateur courant.
     */
    public function pending(): ResponseInterface
    {
        $user     = $this->user();
        $pendings = (new ContractValidationModel())->where('status', 'pending')->findAll();
        $result   = [];

        foreach ($pendings as $step) {
            $contract = $this->contracts->find((int) $step['contract_id']);

            if ($contract === null || $contract['status'] !== 'pending_validation') {
                continue;
            }

            $current = $this->engine->currentStep((int) $contract['id']);

            if ($current === null || (int) $current['id'] !== (int) $step['id']) {
                continue; // pas encore le tour de cette étape
            }

            if ($this->engine->canAct($user, $contract, $step)) {
                $result[] = ['contract' => $contract, 'step' => $step];
            }
        }

        return $this->ok($result);
    }

    /**
     * Vue consolidée N+1 : contrats de l'équipe (tous statuts).
     */
    public function team(): ResponseInterface
    {
        $user    = $this->user();
        $teamIds = array_column(
            (new UserModel())->select('id')->where('manager_id', $user['id'])->findAll(),
            'id'
        );

        if ($teamIds === []) {
            return $this->ok([]);
        }

        $builder = $this->contracts->builder()->whereIn('owner_id', $teamIds);

        if ($status = $this->request->getGet('status')) {
            $builder->whereIn('status', explode(',', (string) $status));
        }
        if ($ownerId = $this->request->getGet('owner_id')) {
            $builder->where('owner_id', (int) $ownerId);
        }

        return $this->ok($builder->orderBy('updated_at', 'DESC')->get()->getResultArray());
    }

    public function approve(int $contractId): ResponseInterface
    {
        return $this->act($contractId, 'approve');
    }

    public function reject(int $contractId): ResponseInterface
    {
        return $this->act($contractId, 'reject');
    }

    public function requestChanges(int $contractId): ResponseInterface
    {
        return $this->act($contractId, 'request_changes');
    }

    private function act(int $contractId, string $action): ResponseInterface
    {
        $contract = $this->contracts->find($contractId);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        if ($contract['status'] !== 'pending_validation') {
            return $this->error('Ce contrat n\'est pas en attente de validation.', 409);
        }

        $step = $this->engine->currentStep($contractId);

        if ($step === null) {
            return $this->error('Aucune étape de validation en attente.', 409);
        }

        $user = $this->user();

        if (! $this->engine->canAct($user, $contract, $step)) {
            return $this->error('Vous n\'êtes pas habilité à traiter cette étape de validation.', 403);
        }

        $comment = $this->payload()['comment'] ?? null;

        $newStatus = match ($action) {
            'approve'         => $this->engine->approve($user, $contract, $step, $comment),
            'reject'          => $this->engine->reject($user, $contract, $step, $comment, false),
            'request_changes' => $this->engine->reject($user, $contract, $step, $comment, true),
        };

        AuditLogger::log((int) $user['id'], 'validation_' . $action, 'contract', $contractId, [
            'step_order' => $step['step_order'],
            'comment'    => $comment,
        ]);

        return $this->ok(
            ['contract_status' => $newStatus],
            'Décision enregistrée.'
        );
    }
}
