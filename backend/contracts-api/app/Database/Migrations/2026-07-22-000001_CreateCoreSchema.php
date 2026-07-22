<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * Schéma complet de la plateforme de gestion des contrats juridiques BASAN.
 * Base cible : PostgreSQL.
 */
class CreateCoreSchema extends Migration
{
    public function up(): void
    {
        // ---- Référentiels ----
        $this->forge->addField([
            'id'         => ['type' => 'BIGINT', 'auto_increment' => true],
            'name'       => ['type' => 'VARCHAR', 'constraint' => 150],
            'code'       => ['type' => 'VARCHAR', 'constraint' => 50],
            'is_active'  => ['type' => 'BOOLEAN', 'default' => true],
            'created_at' => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at' => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('code');
        $this->forge->createTable('entities');

        $this->forge->addField([
            'id'         => ['type' => 'BIGINT', 'auto_increment' => true],
            'name'       => ['type' => 'VARCHAR', 'constraint' => 150],
            'code'       => ['type' => 'VARCHAR', 'constraint' => 50],
            'is_active'  => ['type' => 'BOOLEAN', 'default' => true],
            'created_at' => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at' => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('code');
        $this->forge->createTable('contract_types');

        // ---- Utilisateurs ----
        $this->forge->addField([
            'id'            => ['type' => 'BIGINT', 'auto_increment' => true],
            'email'         => ['type' => 'VARCHAR', 'constraint' => 190],
            'password_hash' => ['type' => 'VARCHAR', 'constraint' => 255],
            'first_name'    => ['type' => 'VARCHAR', 'constraint' => 100],
            'last_name'     => ['type' => 'VARCHAR', 'constraint' => 100],
            'role'          => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'client'],
            'manager_id'    => ['type' => 'BIGINT', 'null' => true],
            'entity_id'     => ['type' => 'BIGINT', 'null' => true],
            'status'        => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'pending'],
            'phone'         => ['type' => 'VARCHAR', 'constraint' => 30, 'null' => true],
            'job_title'     => ['type' => 'VARCHAR', 'constraint' => 150, 'null' => true],
            'last_login_at' => ['type' => 'TIMESTAMP', 'null' => true],
            'created_at'    => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'    => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('email');
        $this->forge->addKey('role');
        $this->forge->addKey('status');
        $this->forge->addForeignKey('manager_id', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_users_manager');
        $this->forge->addForeignKey('entity_id', 'entities', 'id', 'SET NULL', 'SET NULL', 'fk_users_entity');
        $this->forge->createTable('users');

        // ---- Bibliothèque : modèles et clauses ----
        $this->forge->addField([
            'id'               => ['type' => 'BIGINT', 'auto_increment' => true],
            'name'             => ['type' => 'VARCHAR', 'constraint' => 255],
            'description'      => ['type' => 'TEXT', 'null' => true],
            'contract_type_id' => ['type' => 'BIGINT', 'null' => true],
            'content'          => ['type' => 'TEXT'],
            'variables'        => ['type' => 'JSONB', 'null' => true],
            'status'           => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'draft'],
            'created_by'       => ['type' => 'BIGINT', 'null' => true],
            'created_at'       => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'       => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey('status');
        $this->forge->addForeignKey('contract_type_id', 'contract_types', 'id', 'SET NULL', 'SET NULL', 'fk_templates_type');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_templates_creator');
        $this->forge->createTable('templates');

        $this->forge->addField([
            'id'         => ['type' => 'BIGINT', 'auto_increment' => true],
            'title'      => ['type' => 'VARCHAR', 'constraint' => 255],
            'category'   => ['type' => 'VARCHAR', 'constraint' => 100, 'null' => true],
            'content'    => ['type' => 'TEXT'],
            'status'     => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'active'],
            'created_by' => ['type' => 'BIGINT', 'null' => true],
            'created_at' => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at' => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_clauses_creator');
        $this->forge->createTable('clauses');

        // ---- Workflows de validation ----
        $this->forge->addField([
            'id'               => ['type' => 'BIGINT', 'auto_increment' => true],
            'name'             => ['type' => 'VARCHAR', 'constraint' => 255],
            'contract_type_id' => ['type' => 'BIGINT', 'null' => true],
            'entity_id'        => ['type' => 'BIGINT', 'null' => true],
            'conditions'       => ['type' => 'JSONB', 'null' => true],
            'is_active'        => ['type' => 'BOOLEAN', 'default' => true],
            'created_at'       => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'       => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addForeignKey('contract_type_id', 'contract_types', 'id', 'SET NULL', 'SET NULL', 'fk_workflows_type');
        $this->forge->addForeignKey('entity_id', 'entities', 'id', 'SET NULL', 'SET NULL', 'fk_workflows_entity');
        $this->forge->createTable('workflows');

        $this->forge->addField([
            'id'            => ['type' => 'BIGINT', 'auto_increment' => true],
            'workflow_id'   => ['type' => 'BIGINT'],
            'step_order'    => ['type' => 'INT'],
            'name'          => ['type' => 'VARCHAR', 'constraint' => 255],
            'approver_role' => ['type' => 'VARCHAR', 'constraint' => 20],
            'approver_id'   => ['type' => 'BIGINT', 'null' => true],
            'created_at'    => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey(['workflow_id', 'step_order']);
        $this->forge->addForeignKey('workflow_id', 'workflows', 'id', 'CASCADE', 'CASCADE', 'fk_steps_workflow');
        $this->forge->addForeignKey('approver_id', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_steps_approver');
        $this->forge->createTable('workflow_steps');

        // ---- Contrats ----
        $this->forge->addField([
            'id'               => ['type' => 'BIGINT', 'auto_increment' => true],
            'reference'        => ['type' => 'VARCHAR', 'constraint' => 30],
            'title'            => ['type' => 'VARCHAR', 'constraint' => 255],
            'description'      => ['type' => 'TEXT', 'null' => true],
            'contract_type_id' => ['type' => 'BIGINT', 'null' => true],
            'entity_id'        => ['type' => 'BIGINT', 'null' => true],
            'status'           => ['type' => 'VARCHAR', 'constraint' => 30, 'default' => 'draft'],
            'owner_id'         => ['type' => 'BIGINT'],
            'created_by'       => ['type' => 'BIGINT', 'null' => true],
            'template_id'      => ['type' => 'BIGINT', 'null' => true],
            'workflow_id'      => ['type' => 'BIGINT', 'null' => true],
            'amount'           => ['type' => 'NUMERIC', 'constraint' => '14,2', 'null' => true],
            'currency'         => ['type' => 'VARCHAR', 'constraint' => 3, 'default' => 'EUR'],
            'start_date'       => ['type' => 'DATE', 'null' => true],
            'end_date'         => ['type' => 'DATE', 'null' => true],
            'renewal_date'     => ['type' => 'DATE', 'null' => true],
            'parties'          => ['type' => 'JSONB', 'null' => true],
            'metadata'         => ['type' => 'JSONB', 'null' => true],
            'content'          => ['type' => 'TEXT', 'null' => true],
            'file_path'        => ['type' => 'VARCHAR', 'constraint' => 500, 'null' => true],
            'current_version'  => ['type' => 'INT', 'default' => 1],
            'created_at'       => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'       => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('reference');
        $this->forge->addKey('status');
        $this->forge->addKey('owner_id');
        $this->forge->addKey('end_date');
        $this->forge->addForeignKey('contract_type_id', 'contract_types', 'id', 'SET NULL', 'SET NULL', 'fk_contracts_type');
        $this->forge->addForeignKey('entity_id', 'entities', 'id', 'SET NULL', 'SET NULL', 'fk_contracts_entity');
        $this->forge->addForeignKey('owner_id', 'users', 'id', 'CASCADE', 'CASCADE', 'fk_contracts_owner');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_contracts_creator');
        $this->forge->addForeignKey('template_id', 'templates', 'id', 'SET NULL', 'SET NULL', 'fk_contracts_template');
        $this->forge->addForeignKey('workflow_id', 'workflows', 'id', 'SET NULL', 'SET NULL', 'fk_contracts_workflow');
        $this->forge->createTable('contracts');

        $this->forge->addField([
            'id'             => ['type' => 'BIGINT', 'auto_increment' => true],
            'contract_id'    => ['type' => 'BIGINT'],
            'version_number' => ['type' => 'INT'],
            'content'        => ['type' => 'TEXT', 'null' => true],
            'file_path'      => ['type' => 'VARCHAR', 'constraint' => 500, 'null' => true],
            'change_summary' => ['type' => 'VARCHAR', 'constraint' => 500, 'null' => true],
            'created_by'     => ['type' => 'BIGINT', 'null' => true],
            'created_at'     => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey(['contract_id', 'version_number']);
        $this->forge->addForeignKey('contract_id', 'contracts', 'id', 'CASCADE', 'CASCADE', 'fk_versions_contract');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_versions_creator');
        $this->forge->createTable('contract_versions');

        $this->forge->addField([
            'id'               => ['type' => 'BIGINT', 'auto_increment' => true],
            'contract_id'      => ['type' => 'BIGINT'],
            'workflow_step_id' => ['type' => 'BIGINT', 'null' => true],
            'step_order'       => ['type' => 'INT'],
            'approver_role'    => ['type' => 'VARCHAR', 'constraint' => 20],
            'validator_id'     => ['type' => 'BIGINT', 'null' => true],
            'status'           => ['type' => 'VARCHAR', 'constraint' => 30, 'default' => 'pending'],
            'comment'          => ['type' => 'TEXT', 'null' => true],
            'acted_at'         => ['type' => 'TIMESTAMP', 'null' => true],
            'created_at'       => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'       => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey(['contract_id', 'status']);
        $this->forge->addForeignKey('contract_id', 'contracts', 'id', 'CASCADE', 'CASCADE', 'fk_validations_contract');
        $this->forge->addForeignKey('workflow_step_id', 'workflow_steps', 'id', 'SET NULL', 'SET NULL', 'fk_validations_step');
        $this->forge->addForeignKey('validator_id', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_validations_validator');
        $this->forge->createTable('contract_validations');

        // ---- Alertes, notifications, audit ----
        $this->forge->addField([
            'id'               => ['type' => 'BIGINT', 'auto_increment' => true],
            'contract_type_id' => ['type' => 'BIGINT', 'null' => true],
            'days_before'      => ['type' => 'JSONB'],
            'channels'         => ['type' => 'JSONB', 'null' => true],
            'is_active'        => ['type' => 'BOOLEAN', 'default' => true],
            'created_at'       => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'       => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addForeignKey('contract_type_id', 'contract_types', 'id', 'CASCADE', 'CASCADE', 'fk_alert_settings_type');
        $this->forge->createTable('alert_settings');

        $this->forge->addField([
            'id'          => ['type' => 'BIGINT', 'auto_increment' => true],
            'user_id'     => ['type' => 'BIGINT'],
            'title'       => ['type' => 'VARCHAR', 'constraint' => 255],
            'message'     => ['type' => 'TEXT'],
            'type'        => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'info'],
            'is_read'     => ['type' => 'BOOLEAN', 'default' => false],
            'contract_id' => ['type' => 'BIGINT', 'null' => true],
            'created_at'  => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey(['user_id', 'is_read']);
        $this->forge->addForeignKey('user_id', 'users', 'id', 'CASCADE', 'CASCADE', 'fk_notifications_user');
        $this->forge->addForeignKey('contract_id', 'contracts', 'id', 'CASCADE', 'CASCADE', 'fk_notifications_contract');
        $this->forge->createTable('notifications');

        $this->forge->addField([
            'id'            => ['type' => 'BIGINT', 'auto_increment' => true],
            'user_id'       => ['type' => 'BIGINT', 'null' => true],
            'action'        => ['type' => 'VARCHAR', 'constraint' => 100],
            'resource_type' => ['type' => 'VARCHAR', 'constraint' => 50],
            'resource_id'   => ['type' => 'BIGINT', 'null' => true],
            'details'       => ['type' => 'JSONB', 'null' => true],
            'ip_address'    => ['type' => 'VARCHAR', 'constraint' => 45, 'null' => true],
            'created_at'    => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey(['resource_type', 'resource_id']);
        $this->forge->addKey('user_id');
        $this->forge->addForeignKey('user_id', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_audit_user');
        $this->forge->createTable('audit_logs');

        // ---- Jobs d'import massif (alimentés par le service FastAPI) ----
        $this->forge->addField([
            'id'             => ['type' => 'BIGINT', 'auto_increment' => true],
            'job_type'       => ['type' => 'VARCHAR', 'constraint' => 50, 'default' => 'contracts'],
            'file_name'      => ['type' => 'VARCHAR', 'constraint' => 255],
            'status'         => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'pending'],
            'total_rows'     => ['type' => 'INT', 'default' => 0],
            'processed_rows' => ['type' => 'INT', 'default' => 0],
            'error_rows'     => ['type' => 'INT', 'default' => 0],
            'errors'         => ['type' => 'JSONB', 'null' => true],
            'result'         => ['type' => 'JSONB', 'null' => true],
            'created_by'     => ['type' => 'BIGINT', 'null' => true],
            'finished_at'    => ['type' => 'TIMESTAMP', 'null' => true],
            'created_at'     => ['type' => 'TIMESTAMP', 'null' => true],
            'updated_at'     => ['type' => 'TIMESTAMP', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey('status');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_import_jobs_user');
        $this->forge->createTable('import_jobs');
    }

    public function down(): void
    {
        foreach ([
            'import_jobs', 'audit_logs', 'notifications', 'alert_settings',
            'contract_validations', 'contract_versions', 'contracts',
            'workflow_steps', 'workflows', 'clauses', 'templates',
            'users', 'contract_types', 'entities',
        ] as $table) {
            $this->forge->dropTable($table, true);
        }
    }
}
