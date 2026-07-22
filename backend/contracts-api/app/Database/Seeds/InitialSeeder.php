<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Données initiales : entités du groupe, types de contrats,
 * compte administrateur, workflow de validation par défaut
 * et paliers d'alerte (J-90 / J-60 / J-30 / J-15 / J-7).
 */
class InitialSeeder extends Seeder
{
    public function run(): void
    {
        $now = date('Y-m-d H:i:s');

        // Entités du groupe (exemples — à adapter avec le client)
        $this->db->table('entities')->insertBatch([
            ['name' => 'BASAN Holding', 'code' => 'HOLDING', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'BASAN Distribution', 'code' => 'DISTRIB', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'BASAN Services', 'code' => 'SERVICES', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);

        // Types de contrats (cahier des charges §3.1)
        $this->db->table('contract_types')->insertBatch([
            ['name' => 'Contrat fournisseur', 'code' => 'FOURNISSEUR', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Contrat client', 'code' => 'CLIENT', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Contrat de vente', 'code' => 'VENTE', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Contrat de travail', 'code' => 'TRAVAIL', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Contrat partenaire', 'code' => 'PARTENAIRE', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Convention d\'avenant', 'code' => 'AVENANT', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Convention spécifique', 'code' => 'CONVENTION', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Contrat interne', 'code' => 'INTERNE', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);

        // Compte administrateur initial — CHANGER LE MOT DE PASSE EN PRODUCTION
        $this->db->table('users')->insert([
            'email'         => 'admin@basan.local',
            'password_hash' => password_hash('Admin@Basan2026', PASSWORD_BCRYPT),
            'first_name'    => 'Admin',
            'last_name'     => 'BASAN',
            'role'          => 'admin',
            'status'        => 'active',
            'created_at'    => $now,
            'updated_at'    => $now,
        ]);

        // Workflow de validation par défaut : N+1 puis juridique
        $this->db->table('workflows')->insert([
            'name'       => 'Circuit standard (N+1 puis juridique)',
            'is_active'  => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
        $workflowId = $this->db->insertID();

        $this->db->table('workflow_steps')->insertBatch([
            ['workflow_id' => $workflowId, 'step_order' => 1, 'name' => 'Validation supérieur hiérarchique', 'approver_role' => 'n1', 'created_at' => $now],
            ['workflow_id' => $workflowId, 'step_order' => 2, 'name' => 'Validation équipe juridique', 'approver_role' => 'juridique', 'created_at' => $now],
        ]);

        // Paliers d'alerte par défaut (§4.5)
        $this->db->table('alert_settings')->insert([
            'contract_type_id' => null,
            'days_before'      => json_encode([90, 60, 30, 15, 7]),
            'channels'         => json_encode(['email', 'in_app']),
            'is_active'        => true,
            'created_at'       => $now,
            'updated_at'       => $now,
        ]);
    }
}
