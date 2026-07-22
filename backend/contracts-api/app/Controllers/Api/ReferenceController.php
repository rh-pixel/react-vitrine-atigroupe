<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

class ReferenceController extends BaseApiController
{
    public function contractTypes(): ResponseInterface
    {
        return $this->ok(
            model('ContractTypeModel')->where('is_active', true)->orderBy('name', 'ASC')->findAll()
        );
    }

    public function entities(): ResponseInterface
    {
        return $this->ok(
            model('EntityModel')->where('is_active', true)->orderBy('name', 'ASC')->findAll()
        );
    }
}
