<?php

namespace App\Libraries;

use App\Models\AuditLogModel;

/**
 * Journalisation des actions utilisateurs (traçabilité juridique).
 */
class AuditLogger
{
    /**
     * @param array<string, mixed>|null $details
     */
    public static function log(?int $userId, string $action, string $resourceType, ?int $resourceId = null, ?array $details = null): void
    {
        try {
            (new AuditLogModel())->insert([
                'user_id'       => $userId,
                'action'        => $action,
                'resource_type' => $resourceType,
                'resource_id'   => $resourceId,
                'details'       => $details !== null ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
                'ip_address'    => service('request')->getIPAddress(),
            ]);
        } catch (\Throwable $e) {
            log_message('error', 'Audit log failure: {message}', ['message' => $e->getMessage()]);
        }
    }
}
