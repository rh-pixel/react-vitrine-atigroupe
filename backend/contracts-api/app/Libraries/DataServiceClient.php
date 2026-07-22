<?php

namespace App\Libraries;

use CodeIgniter\HTTP\CURLRequest;
use Config\Services;

/**
 * Client HTTP vers le microservice de traitement de données (FastAPI).
 *
 * Toutes les requêtes inter-services sont authentifiées par un jeton
 * partagé transmis dans le header X-Service-Token.
 */
class DataServiceClient
{
    private CURLRequest $client;

    public function __construct()
    {
        $this->client = Services::curlrequest([
            'baseURI'     => rtrim((string) env('DATA_SERVICE_URL', 'http://localhost:8001'), '/') . '/',
            'timeout'     => (float) env('DATA_SERVICE_TIMEOUT', 120),
            'http_errors' => false,
            'headers'     => [
                'X-Service-Token' => (string) env('SERVICE_TOKEN', 'change-me-service-token'),
            ],
        ]);
    }

    /**
     * Envoie un fichier (import massif ou extraction) au service de données.
     *
     * @param array<string, mixed> $fields Champs additionnels (multipart)
     *
     * @return array{status: int, body: array<string, mixed>}
     */
    public function uploadFile(string $endpoint, string $filePath, string $fileName, array $fields = []): array
    {
        $multipart = $fields + ['file' => new \CURLFile($filePath, mime_content_type($filePath) ?: 'application/octet-stream', $fileName)];

        $response = $this->client->post(ltrim($endpoint, '/'), ['multipart' => $multipart]);

        return $this->toArray($response->getStatusCode(), (string) $response->getBody());
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array{status: int, body: array<string, mixed>}
     */
    public function postJson(string $endpoint, array $payload): array
    {
        $response = $this->client->post(ltrim($endpoint, '/'), ['json' => $payload]);

        return $this->toArray($response->getStatusCode(), (string) $response->getBody());
    }

    /**
     * @return array{status: int, body: array<string, mixed>}
     */
    public function get(string $endpoint, array $query = []): array
    {
        $response = $this->client->get(ltrim($endpoint, '/'), ['query' => $query]);

        return $this->toArray($response->getStatusCode(), (string) $response->getBody());
    }

    /**
     * Récupère un flux binaire (export généré par le service de données).
     *
     * @return array{status: int, content: string, contentType: string}
     */
    public function postForFile(string $endpoint, array $payload): array
    {
        $response = $this->client->post(ltrim($endpoint, '/'), ['json' => $payload]);

        return [
            'status'      => $response->getStatusCode(),
            'content'     => (string) $response->getBody(),
            'contentType' => $response->getHeaderLine('Content-Type'),
        ];
    }

    /**
     * @return array{status: int, body: array<string, mixed>}
     */
    private function toArray(int $status, string $body): array
    {
        $decoded = json_decode($body, true);

        return [
            'status' => $status,
            'body'   => is_array($decoded) ? $decoded : ['raw' => $body],
        ];
    }
}
