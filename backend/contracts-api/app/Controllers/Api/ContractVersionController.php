<?php

namespace App\Controllers\Api;

use App\Libraries\AuditLogger;
use App\Models\ContractModel;
use App\Models\ContractVersionModel;
use CodeIgniter\HTTP\ResponseInterface;

class ContractVersionController extends BaseApiController
{
    private ContractModel $contracts;
    private ContractVersionModel $versions;

    public function __construct()
    {
        $this->contracts = new ContractModel();
        $this->versions  = new ContractVersionModel();
    }

    public function index(int $contractId): ResponseInterface
    {
        if ($this->contracts->find($contractId) === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        return $this->ok(
            $this->versions->where('contract_id', $contractId)->orderBy('version_number', 'DESC')->findAll()
        );
    }

    /**
     * Nouvelle version du contenu du contrat.
     */
    public function create(int $contractId): ResponseInterface
    {
        $contract = $this->contracts->find($contractId);

        if ($contract === null) {
            return $this->error('Contrat introuvable.', 404);
        }

        $data = $this->payload();

        if (! isset($data['content']) || $data['content'] === '') {
            return $this->error('content requis.', 422);
        }

        $versionNumber = (int) $contract['current_version'] + 1;

        $this->versions->insert([
            'contract_id'    => $contractId,
            'version_number' => $versionNumber,
            'content'        => $data['content'],
            'change_summary' => $data['change_summary'] ?? null,
            'created_by'     => $this->user()['id'],
        ]);

        $this->contracts->update($contractId, [
            'content'         => $data['content'],
            'current_version' => $versionNumber,
        ]);

        AuditLogger::log((int) $this->user()['id'], 'new_version', 'contract', $contractId, ['version' => $versionNumber]);

        return $this->created(['version_number' => $versionNumber], 'Nouvelle version enregistrée.');
    }

    /**
     * Comparaison de deux versions : ?from=1&to=2
     * Renvoie un diff ligne à ligne (added / removed / unchanged).
     */
    public function compare(int $contractId): ResponseInterface
    {
        $from = (int) $this->request->getGet('from');
        $to   = (int) $this->request->getGet('to');

        if ($from < 1 || $to < 1) {
            return $this->error('Paramètres from et to requis.', 422);
        }

        $vFrom = $this->versions->where(['contract_id' => $contractId, 'version_number' => $from])->first();
        $vTo   = $this->versions->where(['contract_id' => $contractId, 'version_number' => $to])->first();

        if ($vFrom === null || $vTo === null) {
            return $this->error('Version(s) introuvable(s).', 404);
        }

        return $this->ok([
            'from' => $from,
            'to'   => $to,
            'diff' => $this->diffLines((string) $vFrom['content'], (string) $vTo['content']),
        ]);
    }

    /**
     * Diff LCS ligne à ligne.
     *
     * @return list<array{type: string, line: string}>
     */
    private function diffLines(string $old, string $new): array
    {
        $oldLines = $old === '' ? [] : explode("\n", $old);
        $newLines = $new === '' ? [] : explode("\n", $new);

        $m   = count($oldLines);
        $n   = count($newLines);
        $lcs = array_fill(0, $m + 1, array_fill(0, $n + 1, 0));

        for ($i = $m - 1; $i >= 0; $i--) {
            for ($j = $n - 1; $j >= 0; $j--) {
                $lcs[$i][$j] = $oldLines[$i] === $newLines[$j]
                    ? $lcs[$i + 1][$j + 1] + 1
                    : max($lcs[$i + 1][$j], $lcs[$i][$j + 1]);
            }
        }

        $diff = [];
        $i    = 0;
        $j    = 0;

        while ($i < $m && $j < $n) {
            if ($oldLines[$i] === $newLines[$j]) {
                $diff[] = ['type' => 'unchanged', 'line' => $oldLines[$i]];
                $i++;
                $j++;
            } elseif ($lcs[$i + 1][$j] >= $lcs[$i][$j + 1]) {
                $diff[] = ['type' => 'removed', 'line' => $oldLines[$i]];
                $i++;
            } else {
                $diff[] = ['type' => 'added', 'line' => $newLines[$j]];
                $j++;
            }
        }

        for (; $i < $m; $i++) {
            $diff[] = ['type' => 'removed', 'line' => $oldLines[$i]];
        }
        for (; $j < $n; $j++) {
            $diff[] = ['type' => 'added', 'line' => $newLines[$j]];
        }

        return $diff;
    }
}
