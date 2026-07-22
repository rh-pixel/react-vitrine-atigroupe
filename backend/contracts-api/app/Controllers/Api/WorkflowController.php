<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\WorkflowModel;
use App\Models\WorkflowStepModel;
use CodeIgniter\HTTP\ResponseInterface;

class WorkflowController extends BaseApiController
{
    private WorkflowModel $workflows;
    private WorkflowStepModel $steps;

    public function __construct()
    {
        $this->workflows = new WorkflowModel();
        $this->steps     = new WorkflowStepModel();
    }

    public function index(): ResponseInterface
    {
        $workflows = $this->workflows->orderBy('name', 'ASC')->findAll();

        foreach ($workflows as &$workflow) {
            $workflow['steps'] = $this->steps
                ->where('workflow_id', $workflow['id'])
                ->orderBy('step_order', 'ASC')
                ->findAll();
        }

        return $this->ok($workflows);
    }

    public function show(int $id): ResponseInterface
    {
        $workflow = $this->workflows->find($id);

        if ($workflow === null) {
            return $this->error('Workflow introuvable.', 404);
        }

        $workflow['steps'] = $this->steps->where('workflow_id', $id)->orderBy('step_order', 'ASC')->findAll();

        return $this->ok($workflow);
    }

    /**
     * Body : { "name": "...", "contract_type_id": 1, "entity_id": null,
     *          "steps": [ { "name": "Validation N+1", "approver_role": "n1" },
     *                     { "name": "Validation juridique", "approver_role": "juridique" } ] }
     */
    public function create(): ResponseInterface
    {
        $data = $this->payload();

        if (empty($data['name']) || empty($data['steps']) || ! is_array($data['steps'])) {
            return $this->error('name et steps (liste non vide) requis.', 422);
        }

        $error = $this->validateSteps($data['steps']);

        if ($error !== null) {
            return $this->error($error, 422);
        }

        $id = $this->workflows->insert([
            'name'             => $data['name'],
            'contract_type_id' => $data['contract_type_id'] ?? null,
            'entity_id'        => $data['entity_id'] ?? null,
            'conditions'       => isset($data['conditions']) ? json_encode($data['conditions'], JSON_UNESCAPED_UNICODE) : null,
            'is_active'        => (bool) ($data['is_active'] ?? true),
        ]);

        $this->insertSteps((int) $id, $data['steps']);
        AuditLogger::log((int) $this->user()['id'], 'create', 'workflow', (int) $id);

        return $this->show((int) $id)->setStatusCode(201);
    }

    public function update(int $id): ResponseInterface
    {
        if ($this->workflows->find($id) === null) {
            return $this->error('Workflow introuvable.', 404);
        }

        $data    = $this->payload();
        $updates = array_intersect_key($data, array_flip(['name', 'contract_type_id', 'entity_id', 'is_active']));

        if (array_key_exists('conditions', $data)) {
            $updates['conditions'] = json_encode($data['conditions'], JSON_UNESCAPED_UNICODE);
        }

        if ($updates !== []) {
            $this->workflows->update($id, $updates);
        }

        if (isset($data['steps']) && is_array($data['steps']) && $data['steps'] !== []) {
            $error = $this->validateSteps($data['steps']);

            if ($error !== null) {
                return $this->error($error, 422);
            }

            $this->steps->where('workflow_id', $id)->delete();
            $this->insertSteps($id, $data['steps']);
        }

        AuditLogger::log((int) $this->user()['id'], 'update', 'workflow', $id);

        return $this->show($id);
    }

    public function delete(int $id): ResponseInterface
    {
        if ($this->workflows->find($id) === null) {
            return $this->error('Workflow introuvable.', 404);
        }

        // Désactivation plutôt que suppression : les contrats en cours y font référence.
        $this->workflows->update($id, ['is_active' => false]);
        AuditLogger::log((int) $this->user()['id'], 'deactivate', 'workflow', $id);

        return $this->ok(null, 'Workflow désactivé.');
    }

    // -----------------------------------------------------------------

    private function validateSteps(array $steps): ?string
    {
        $validRoles = ['n1', 'juridique', 'admin'];

        foreach ($steps as $step) {
            if (empty($step['name'])) {
                return 'Chaque étape doit avoir un nom.';
            }

            if (empty($step['approver_role']) || ! in_array($step['approver_role'], $validRoles, true)) {
                return 'approver_role invalide (attendu : n1, juridique ou admin).';
            }
        }

        return null;
    }

    private function insertSteps(int $workflowId, array $steps): void
    {
        foreach (array_values($steps) as $index => $step) {
            $this->steps->insert([
                'workflow_id'   => $workflowId,
                'step_order'    => $index + 1,
                'name'          => $step['name'],
                'approver_role' => $step['approver_role'],
                'approver_id'   => $step['approver_id'] ?? null,
            ]);
        }
    }
}
