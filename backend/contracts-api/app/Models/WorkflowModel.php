<?php

namespace App\Models;

use CodeIgniter\Model;

class WorkflowModel extends Model
{
    protected $table         = 'workflows';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = ['name', 'contract_type_id', 'entity_id', 'conditions', 'is_active'];
    protected $useTimestamps = true;

    /**
     * Sélectionne le workflow applicable à un contrat : le plus spécifique
     * (type + entité), sinon par type, sinon par entité, sinon le défaut.
     */
    public function resolveForContract(array $contract): ?array
    {
        $candidates = $this->where('is_active', true)->findAll();
        $best       = null;
        $bestScore  = -1;

        foreach ($candidates as $wf) {
            $score = 0;

            if ($wf['contract_type_id'] !== null) {
                if ((int) $wf['contract_type_id'] !== (int) $contract['contract_type_id']) {
                    continue;
                }
                $score += 2;
            }

            if ($wf['entity_id'] !== null) {
                if ((int) $wf['entity_id'] !== (int) ($contract['entity_id'] ?? 0)) {
                    continue;
                }
                $score += 1;
            }

            if ($score > $bestScore) {
                $best      = $wf;
                $bestScore = $score;
            }
        }

        return $best;
    }
}
