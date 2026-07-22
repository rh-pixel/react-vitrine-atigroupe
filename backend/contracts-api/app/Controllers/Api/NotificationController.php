<?php

namespace App\Controllers\Api;

use App\Models\NotificationModel;
use CodeIgniter\HTTP\ResponseInterface;

class NotificationController extends BaseApiController
{
    private NotificationModel $notifications;

    public function __construct()
    {
        $this->notifications = new NotificationModel();
    }

    public function index(): ResponseInterface
    {
        ['page' => $page, 'perPage' => $perPage, 'offset' => $offset] = $this->pagination();

        $builder = $this->notifications->builder()->where('user_id', $this->user()['id']);

        if ($this->request->getGet('unread') === '1') {
            $builder->where('is_read', false);
        }

        $total = $builder->countAllResults(false);
        $items = $builder->orderBy('created_at', 'DESC')->get($perPage, $offset)->getResultArray();

        return $this->paginated($items, $total, $page, $perPage);
    }

    public function markRead(int $id): ResponseInterface
    {
        $notification = $this->notifications->find($id);

        if ($notification === null || (int) $notification['user_id'] !== (int) $this->user()['id']) {
            return $this->error('Notification introuvable.', 404);
        }

        $this->notifications->update($id, ['is_read' => true]);

        return $this->ok(null, 'Notification lue.');
    }

    public function markAllRead(): ResponseInterface
    {
        $this->notifications->builder()
            ->where('user_id', $this->user()['id'])
            ->where('is_read', false)
            ->update(['is_read' => true]);

        return $this->ok(null, 'Toutes les notifications ont été marquées comme lues.');
    }
}
