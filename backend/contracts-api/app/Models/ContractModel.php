<?php

namespace App\Models;

use CodeIgniter\Model;

class ContractModel extends Model
{
    protected $table         = 'contracts';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $allowedFields = [
        'reference', 'title', 'description', 'contract_type_id', 'entity_id',
        'status', 'owner_id', 'created_by', 'template_id', 'workflow_id',
        'amount', 'currency', 'start_date', 'end_date', 'renewal_date',
        'parties', 'metadata', 'content', 'file_path', 'current_version',
    ];
    protected $useTimestamps = true;

    public const STATUSES = [
        'draft',              // brouillon
        'submitted',          // soumis au juridique
        'in_review',          // en rédaction / analyse juridique
        'pending_validation', // en attente de validation (workflow)
        'validated',          // validé
        'rejected',           // rejeté
        'active',             // en vigueur
        'expired',            // échu
        'terminated',         // résilié / clôturé
        'archived',           // archivé
    ];

    /**
     * Génère une référence unique de contrat, ex. CTR-2026-000123.
     */
    public function generateReference(): string
    {
        $year = date('Y');
        $next = (int) $this->builder()->countAllResults() + 1;

        do {
            $reference = sprintf('CTR-%s-%06d', $year, $next);
            $next++;
        } while ($this->where('reference', $reference)->first() !== null);

        return $reference;
    }

    /**
     * Restreint la visibilité selon le profil de l'utilisateur.
     */
    public function scopeForUser(array $user)
    {
        $builder = $this->builder();

        switch ($user['role']) {
            case 'admin':
            case 'juridique':
                break; // accès à tous les contrats

            case 'n1':
                $teamIds   = array_column(
                    model('UserModel')->select('id')->where('manager_id', $user['id'])->findAll(),
                    'id'
                );
                $teamIds[] = $user['id'];
                $builder->whereIn('owner_id', $teamIds);
                break;

            default: // client
                $builder->where('owner_id', $user['id']);
        }

        return $builder;
    }
}
