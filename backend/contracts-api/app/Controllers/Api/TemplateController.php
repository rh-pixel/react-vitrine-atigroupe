<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\TemplateModel;
use CodeIgniter\HTTP\ResponseInterface;

class TemplateController extends BaseApiController
{
    private TemplateModel $templates;

    public function __construct()
    {
        $this->templates = new TemplateModel();
    }

    public function index(): ResponseInterface
    {
        $builder = $this->templates->builder();

        // Les non-juristes ne voient que les modèles publiés.
        if (! in_array($this->user()['role'], ['juridique', 'admin'], true)) {
            $builder->where('status', 'published');
        } elseif ($status = $this->request->getGet('status')) {
            $builder->where('status', $status);
        }

        if ($type = $this->request->getGet('contract_type_id')) {
            $builder->where('contract_type_id', (int) $type);
        }
        if ($q = $this->request->getGet('q')) {
            $builder->groupStart()
                ->like('name', (string) $q, 'both', null, true)
                ->orLike('description', (string) $q, 'both', null, true)
                ->groupEnd();
        }

        return $this->ok($builder->orderBy('updated_at', 'DESC')->get()->getResultArray());
    }

    public function show(int $id): ResponseInterface
    {
        $template = $this->templates->find($id);

        if ($template === null) {
            return $this->error('Modèle introuvable.', 404);
        }

        if ($template['status'] !== 'published'
            && ! in_array($this->user()['role'], ['juridique', 'admin'], true)) {
            return $this->error('Modèle introuvable.', 404);
        }

        return $this->ok($template);
    }

    public function create(): ResponseInterface
    {
        $data  = $this->payload();
        $rules = [
            'name'    => 'required|max_length[255]',
            'content' => 'required',
        ];

        if (! $this->validateData($data, $rules)) {
            return $this->error('Données invalides.', 422, $this->validator->getErrors());
        }

        $id = $this->templates->insert([
            'name'             => $data['name'],
            'description'      => $data['description'] ?? null,
            'contract_type_id' => $data['contract_type_id'] ?? null,
            'content'          => $data['content'],
            'variables'        => isset($data['variables']) ? json_encode($data['variables'], JSON_UNESCAPED_UNICODE) : null,
            'status'           => $data['status'] ?? 'draft',
            'created_by'       => $this->user()['id'],
        ]);

        AuditLogger::log((int) $this->user()['id'], 'create', 'template', (int) $id);

        return $this->created($this->templates->find($id));
    }

    public function update(int $id): ResponseInterface
    {
        if ($this->templates->find($id) === null) {
            return $this->error('Modèle introuvable.', 404);
        }

        $data    = $this->payload();
        $updates = array_intersect_key($data, array_flip(['name', 'description', 'contract_type_id', 'content', 'status']));

        if (array_key_exists('variables', $data)) {
            $updates['variables'] = json_encode($data['variables'], JSON_UNESCAPED_UNICODE);
        }

        if (isset($updates['status']) && ! in_array($updates['status'], TemplateModel::STATUSES, true)) {
            return $this->error('Statut invalide.', 422);
        }

        if ($updates === []) {
            return $this->error('Aucun champ modifiable fourni.', 422);
        }

        $this->templates->update($id, $updates);
        AuditLogger::log((int) $this->user()['id'], 'update', 'template', $id);

        return $this->ok($this->templates->find($id), 'Modèle mis à jour.');
    }

    public function archive(int $id): ResponseInterface
    {
        if ($this->templates->find($id) === null) {
            return $this->error('Modèle introuvable.', 404);
        }

        $this->templates->update($id, ['status' => 'archived']);
        AuditLogger::log((int) $this->user()['id'], 'archive', 'template', $id);

        return $this->ok(null, 'Modèle archivé.');
    }

    public function delete(int $id): ResponseInterface
    {
        if ($this->templates->find($id) === null) {
            return $this->error('Modèle introuvable.', 404);
        }

        $this->templates->delete($id);
        AuditLogger::log((int) $this->user()['id'], 'delete', 'template', $id);

        return $this->ok(null, 'Modèle supprimé.');
    }
}
