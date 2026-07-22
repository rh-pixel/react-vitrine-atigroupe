<?php

namespace App\Controllers;

/**
 * Portail web de la plateforme (template CodeIgniter + JS vanilla).
 *
 * Toute la logique métier reste portée par l'API REST /api/v1 ;
 * cette page sert l'application cliente (navigation par hash,
 * fetch + JWT), sans framework ni librairie externe.
 */
class Portal extends BaseController
{
    public function index(): string
    {
        return view('portal');
    }
}
