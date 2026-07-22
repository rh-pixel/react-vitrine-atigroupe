<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Libraries\WorkflowEngine;
use App\Models\ContractModel;
use App\Models\ContractVersionModel;
use CodeIgniter\HTTP\ResponseInterface;

class ContractController extends BaseApiController
{
    private ContractModel $contracts;

    public function __construct()
    {
        $this->contracts = new ContractModel();
    }

    /**
     * Liste avec recherche multicritères et filtres (entité, type, statut).
     */
    public function index(): ResponseInterface
    {
        ['page' => $page, 'perPage' => $perPage, 'offset' => $offset] = $this->pagination();

        $builder = $this->contracts->scopeForUser($this->user());

        if ($type = $this->request->getGet('contract_type_id')) {
            $builder->where('contract_type_id', (int) $type);
        }
        if ($entity = $this->request->getGet('entity_id')) {
            $builder->where('entity_id', (int) $entity);
        }
        if ($status = $this->request->getGet('status')) {
            $builder->whereIn('status', explode(',', (string) $status));
        }
        if ($owner = $this->request->getGet('owner_id')) {
            $builder->where('owner_id', (int) $owner);
        }
        if ($from = $this->request->getGet('end_date_from')) {
            $builder->where('end_date >=', $from);
        }
        if ($to = $this->request->getGet('end_date_to')) {
            $builder->where('end_date <=', $to);
        }
        if ($q = $this->request->getGet('q')) {
            $builder->groupStart()
                ->like('title', (string) $q, 'both', null, true)
                ->orLike('reference', (string) $q, 'both', null, true)
                ->orLike('description', (string) $q, 'both', null, true)
                ->orLike('content', (string) $q, 'both', null, true)
                ->groupEnd();
        }

        $total = $builder->countAllResults(false);
        $items = $builder->orderBy('updated_at', 'DESC')->get($perPage, $offset)->getResultArray();

        return $this->paginated($items, $total, $page, $perPage);
    }

    public function show(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        return $this->ok($contract);
    }

    /**
     * Création d'un contrat (demande client ou rédaction juridique).
     */
    public function create(): ResponseInterface
    {
        $data  = $this->payload();
        $rules = [
            'title'            => 'required|max_length[255]',
            'contract_type_id' => 'required|is_natural_no_zero',
        ];

        if (! $this->validateData($data, $rules)) {
            return $this->error('Données invalides.', 422, $this->validator->getErrors());
        }

        $user = $this->user();

        $id = $this->contracts->insert([
            'reference'        => $this->contracts->generateReference(),
            'title'            => $data['title'],
            'description'      => $data['description'] ?? null,
            'contract_type_id' => (int) $data['contract_type_id'],
            'entity_id'        => isset($data['entity_id']) ? (int) $data['entity_id'] : ($user['entity_id'] ?? null),
            'status'           => 'draft',
            'owner_id'         => $data['owner_id'] ?? $user['id'],
            'created_by'       => $user['id'],
            'template_id'      => $data['template_id'] ?? null,
            'amount'           => $data['amount'] ?? null,
            'currency'         => $data['currency'] ?? 'EUR',
            'start_date'       => $data['start_date'] ?? null,
            'end_date'         => $data['end_date'] ?? null,
            'renewal_date'     => $data['renewal_date'] ?? null,
            'parties'          => isset($data['parties']) ? json_encode($data['parties'], JSON_UNESCAPED_UNICODE) : null,
            'metadata'         => isset($data['metadata']) ? json_encode($data['metadata'], JSON_UNESCAPED_UNICODE) : null,
            'content'          => $data['content'] ?? null,
            'current_version'  => 1,
        ]);

        $contract = $this->contracts->find($id);

        (new ContractVersionModel())->insert([
            'contract_id'    => $id,
            'version_number' => 1,
            'content'        => $contract['content'],
            'change_summary' => 'Version initiale',
            'created_by'     => $user['id'],
        ]);

        AuditLogger::log((int) $user['id'], 'create', 'contract', (int) $id, ['reference' => $contract['reference']]);

        return $this->created($contract);
    }

    public function update(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        if (! $this->canEdit($contract)) {
            return $this->error('Ce contrat ne peut plus être modifié dans son statut actuel.', 409);
        }

        $data    = $this->payload();
        $allowed = [
            'title', 'description', 'contract_type_id', 'entity_id', 'amount',
            'currency', 'start_date', 'end_date', 'renewal_date', 'content',
        ];
        $updates = array_intersect_key($data, array_flip($allowed));

        foreach (['parties', 'metadata'] as $jsonField) {
            if (array_key_exists($jsonField, $data)) {
                $updates[$jsonField] = json_encode($data[$jsonField], JSON_UNESCAPED_UNICODE);
            }
        }

        if ($updates === []) {
            return $this->error('Aucun champ modifiable fourni.', 422);
        }

        $this->contracts->update($id, $updates);
        AuditLogger::log((int) $this->user()['id'], 'update', 'contract', $id, ['fields' => array_keys($updates)]);

        return $this->ok($this->contracts->find($id), 'Contrat mis à jour.');
    }

    public function delete(int $id): ResponseInterface
    {
        $contract = $this->contracts->find($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        $this->contracts->delete($id);
        AuditLogger::log((int) $this->user()['id'], 'delete', 'contract', $id, ['reference' => $contract['reference']]);

        return $this->ok(null, 'Contrat supprimé.');
    }

    /**
     * Soumission : lance le circuit de validation.
     */
    public function submit(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        if (! in_array($contract['status'], ['draft', 'rejected'], true)) {
            return $this->error('Seul un contrat en brouillon (ou rejeté) peut être soumis.', 409);
        }

        $result = (new WorkflowEngine())->start($contract);
        $fresh  = $this->contracts->find($id);

        AuditLogger::log((int) $this->user()['id'], 'submit', 'contract', $id, [
            'workflow_id' => $result['workflow']['id'] ?? null,
        ]);

        return $this->ok($fresh, 'Contrat soumis pour validation.');
    }

    public function close(int $id): ResponseInterface
    {
        return $this->transition($id, ['validated', 'active', 'expired'], 'terminated', 'close', 'Contrat clôturé.');
    }

    public function archive(int $id): ResponseInterface
    {
        return $this->transition($id, ['terminated', 'expired', 'validated', 'rejected'], 'archived', 'archive', 'Contrat archivé.');
    }

    /**
     * Dépôt d'un fichier signé/scanné rattaché au contrat.
     */
    public function upload(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        $file = $this->request->getFile('file');

        if ($file === null || ! $file->isValid()) {
            return $this->error('Fichier manquant ou invalide.', 422);
        }

        $allowed = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg'];

        if (! in_array(strtolower($file->getClientExtension()), $allowed, true)) {
            return $this->error('Format non autorisé (pdf, doc, docx, png, jpg).', 422);
        }

        $dir  = WRITEPATH . 'uploads/contracts/' . $id;
        $name = $file->getRandomName();
        $file->move($dir, $name);

        $this->contracts->update($id, ['file_path' => 'uploads/contracts/' . $id . '/' . $name]);
        AuditLogger::log((int) $this->user()['id'], 'upload_file', 'contract', $id, ['file' => $file->getClientName()]);

        return $this->ok(['file_path' => 'uploads/contracts/' . $id . '/' . $name], 'Fichier déposé.');
    }

    /**
     * Téléchargement sécurisé du document du contrat.
     */
    public function download(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        if (empty($contract['file_path']) || ! is_file(WRITEPATH . $contract['file_path'])) {
            return $this->error('Aucun document attaché à ce contrat.', 404);
        }

        AuditLogger::log((int) $this->user()['id'], 'download_file', 'contract', $id);

        return $this->response->download(WRITEPATH . $contract['file_path'], null)
            ->setFileName($contract['reference'] . '.' . pathinfo($contract['file_path'], PATHINFO_EXTENSION));
    }

    /**
     * Historique complet (audit) d'un contrat.
     */
    public function history(int $id): ResponseInterface
    {
        $contract = $this->findVisible($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        $logs = model('AuditLogModel')
            ->where('resource_type', 'contract')
            ->where('resource_id', $id)
            ->orderBy('created_at', 'DESC')
            ->findAll();

        $validations = model('ContractValidationModel')
            ->where('contract_id', $id)
            ->orderBy('step_order', 'ASC')
            ->findAll();

        return $this->ok(['audit' => $logs, 'validations' => $validations]);
    }

    /**
     * Échéances à venir (calendrier / alertes J-90 à J-7).
     */
    public function deadlines(): ResponseInterface
    {
        $days    = min(365, max(1, (int) ($this->request->getGet('days') ?? 90)));
        $builder = $this->contracts->scopeForUser($this->user());

        $items = $builder
            ->whereNotIn('status', ['archived', 'terminated'])
            ->where('end_date IS NOT NULL')
            ->where('end_date >=', date('Y-m-d'))
            ->where('end_date <=', date('Y-m-d', strtotime("+{$days} days")))
            ->orderBy('end_date', 'ASC')
            ->get()
            ->getResultArray();

        return $this->ok($items);
    }

    // -----------------------------------------------------------------

    private function findVisible(int $id): ?array
    {
        $contract = $this->contracts->find($id);

        if ($contract === null) {
            return null;
        }

        $user = $this->user();

        if (in_array($user['role'], ['admin', 'juridique'], true)) {
            return $contract;
        }

        if ($user['role'] === 'n1') {
            $owner = model('UserModel')->find((int) $contract['owner_id']);

            if ((int) $contract['owner_id'] === (int) $user['id']
                || ($owner !== null && (int) ($owner['manager_id'] ?? 0) === (int) $user['id'])) {
                return $contract;
            }

            return null;
        }

        return (int) $contract['owner_id'] === (int) $user['id'] ? $contract : null;
    }

    private function canEdit(array $contract): bool
    {
        $user = $this->user();

        if (in_array($user['role'], ['admin', 'juridique'], true)) {
            return ! in_array($contract['status'], ['archived'], true);
        }

        return in_array($contract['status'], ['draft', 'rejected'], true);
    }

    private function transition(int $id, array $fromStatuses, string $to, string $action, string $message): ResponseInterface
    {
        $contract = $this->contracts->find($id);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        if (! in_array($contract['status'], $fromStatuses, true)) {
            return $this->error(sprintf('Transition impossible depuis le statut "%s".', $contract['status']), 409);
        }

        $this->contracts->update($id, ['status' => $to]);
        AuditLogger::log((int) $this->user()['id'], $action, 'contract', $id);

        return $this->ok($this->contracts->find($id), $message);
    }
}
