<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\ClauseModel;
use CodeIgniter\HTTP\ResponseInterface;

class ClauseController extends BaseApiController
{
    private ClauseModel $clauses;

    public function __construct()
    {
        $this->clauses = new ClauseModel();
    }

    public function index(): ResponseInterface
    {
        $builder = $this->clauses->builder();

        if ($category = $this->request->getGet('category')) {
            $builder->where('category', $category);
        }
        if ($q = $this->request->getGet('q')) {
            $builder->groupStart()
                ->like('title', (string) $q, 'both', null, true)
                ->orLike('content', (string) $q, 'both', null, true)
                ->groupEnd();
        }

        return $this->ok($builder->orderBy('title', 'ASC')->get()->getResultArray());
    }

    public function show(int $id): ResponseInterface
    {
        $clause = $this->clauses->find($id);

        return $clause === null
            ? $this->error('Clause introuvable.', 404)
            : $this->ok($clause);
    }

    public function create(): ResponseInterface
    {
        $data  = $this->payload();
        $rules = ['title' => 'required|max_length[255]', 'content' => 'required'];

        if (! $this->validateData($data, $rules)) {
            return $this->error('Données invalides.', 422, $this->validator->getErrors());
        }

        $id = $this->clauses->insert([
            'title'      => $data['title'],
            'category'   => $data['category'] ?? null,
            'content'    => $data['content'],
            'status'     => $data['status'] ?? 'active',
            'created_by' => $this->user()['id'],
        ]);

        AuditLogger::log((int) $this->user()['id'], 'create', 'clause', (int) $id);

        return $this->created($this->clauses->find($id));
    }

    public function update(int $id): ResponseInterface
    {
        if ($this->clauses->find($id) === null) {
            return $this->error('Clause introuvable.', 404);
        }

        $updates = array_intersect_key($this->payload(), array_flip(['title', 'category', 'content', 'status']));

        if ($updates === []) {
            return $this->error('Aucun champ modifiable fourni.', 422);
        }

        $this->clauses->update($id, $updates);
        AuditLogger::log((int) $this->user()['id'], 'update', 'clause', $id);

        return $this->ok($this->clauses->find($id), 'Clause mise à jour.');
    }

    public function delete(int $id): ResponseInterface
    {
        if ($this->clauses->find($id) === null) {
            return $this->error('Clause introuvable.', 404);
        }

        $this->clauses->delete($id);
        AuditLogger::log((int) $this->user()['id'], 'delete', 'clause', $id);

        return $this->ok(null, 'Clause supprimée.');
    }
}
