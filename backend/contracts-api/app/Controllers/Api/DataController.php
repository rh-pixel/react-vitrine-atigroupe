<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Libraries\DataServiceClient;
use App\Models\ImportJobModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Passerelle vers le microservice de traitement de données (FastAPI) :
 * imports massifs (Excel/CSV), extraction de documents (PDF/scan)
 * et exports (PDF, DOCX, XLSX, CSV, TXT).
 */
class DataController extends BaseApiController
{
    private DataServiceClient $dataService;

    public function __construct()
    {
        $this->dataService = new DataServiceClient();
    }

    /**
     * Import massif de contrats depuis un fichier Excel ou CSV.
     */
    public function import(): ResponseInterface
    {
        $file = $this->request->getFile('file');

        if ($file === null || ! $file->isValid()) {
            return $this->error('Fichier manquant ou invalide.', 422);
        }

        if (! in_array(strtolower($file->getClientExtension()), ['xlsx', 'xls', 'csv'], true)) {
            return $this->error('Format non supporté pour l\'import (xlsx, xls, csv).', 422);
        }

        $response = $this->dataService->uploadFile(
            'api/imports/contracts',
            $file->getTempName(),
            $file->getClientName(),
            ['created_by' => (string) $this->user()['id']]
        );

        AuditLogger::log((int) $this->user()['id'], 'bulk_import', 'import_job', null, [
            'file' => $file->getClientName(),
        ]);

        return $this->respond([
            'status'  => $response['status'] < 400 ? 'success' : 'error',
            'message' => $response['body']['message'] ?? 'Import transmis au service de traitement.',
            'data'    => $response['body'],
        ], $response['status']);
    }

    public function importJobs(): ResponseInterface
    {
        ['page' => $page, 'perPage' => $perPage, 'offset' => $offset] = $this->pagination();

        $model = new ImportJobModel();
        $total = $model->builder()->countAllResults(false);
        $items = $model->orderBy('created_at', 'DESC')->findAll($perPage, $offset);

        return $this->paginated($items, $total, $page, $perPage);
    }

    public function importJob(int $id): ResponseInterface
    {
        $job = (new ImportJobModel())->find($id);

        return $job === null
            ? $this->error('Job d\'import introuvable.', 404)
            : $this->ok($job);
    }

    /**
     * Export de contrats — délégué au service de données.
     * Body : { "format": "pdf|docx|xlsx|csv|txt", "filters": { ... } }
     */
    public function export(): ResponseInterface
    {
        $data   = $this->payload();
        $format = strtolower((string) ($data['format'] ?? 'xlsx'));

        if (! in_array($format, ['pdf', 'docx', 'xlsx', 'csv', 'txt'], true)) {
            return $this->error('Format non supporté (pdf, docx, xlsx, csv, txt).', 422);
        }

        $user   = $this->user();
        $filters = (array) ($data['filters'] ?? []);

        // Les non-juristes n'exportent que leurs propres contrats.
        if (! in_array($user['role'], ['admin', 'juridique'], true)) {
            $filters['owner_id'] = (int) $user['id'];
        }

        $response = $this->dataService->postForFile('api/exports/contracts', [
            'format'  => $format,
            'filters' => (object) $filters, // objet JSON même vide ({} et non [])
        ]);

        if ($response['status'] >= 400) {
            $decoded = json_decode($response['content'], true);
            $detail  = $decoded['detail'] ?? 'Échec de l\'export.';

            return $this->error(is_string($detail) ? $detail : json_encode($detail, JSON_UNESCAPED_UNICODE), $response['status']);
        }

        AuditLogger::log((int) $user['id'], 'export', 'contract', null, ['format' => $format]);

        return $this->response
            ->setContentType($response['contentType'] ?: 'application/octet-stream')
            ->setHeader('Content-Disposition', 'attachment; filename="contrats-export.' . $format . '"')
            ->setBody($response['content']);
    }

    /**
     * Extraction du contenu d'un document (PDF, scan/image) en texte éditable.
     */
    public function extract(): ResponseInterface
    {
        $file = $this->request->getFile('file');

        if ($file === null || ! $file->isValid()) {
            return $this->error('Fichier manquant ou invalide.', 422);
        }

        if (! in_array(strtolower($file->getClientExtension()), ['pdf', 'png', 'jpg', 'jpeg', 'tiff'], true)) {
            return $this->error('Format non supporté pour l\'extraction (pdf, png, jpg, tiff).', 422);
        }

        $response = $this->dataService->uploadFile(
            'api/extraction/document',
            $file->getTempName(),
            $file->getClientName()
        );

        AuditLogger::log((int) $this->user()['id'], 'extract_document', 'contract', null, [
            'file' => $file->getClientName(),
        ]);

        return $this->respond([
            'status'  => $response['status'] < 400 ? 'success' : 'error',
            'message' => $response['body']['message'] ?? null,
            'data'    => $response['body'],
        ], $response['status']);
    }
}
