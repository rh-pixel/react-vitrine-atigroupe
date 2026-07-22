<?php

namespace App\Libraries;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * Émission et vérification des jetons JWT (HS256).
 */
class JwtService
{
    private string $secret;
    private string $issuer;
    private int $accessTtl;
    private int $refreshTtl;

    public function __construct()
    {
        $this->secret     = (string) env('JWT_SECRET', 'change-me-in-production');
        $this->issuer     = (string) env('JWT_ISSUER', 'basan-contracts-api');
        $this->accessTtl  = (int) env('JWT_ACCESS_TTL', 3600);        // 1 heure
        $this->refreshTtl = (int) env('JWT_REFRESH_TTL', 604800);     // 7 jours
    }

    /**
     * @param array<string, mixed> $user
     */
    public function generateAccessToken(array $user): string
    {
        return $this->encode([
            'sub'    => (string) $user['id'],
            'email'  => $user['email'],
            'role'   => $user['role'],
            'type'   => 'access',
        ], $this->accessTtl);
    }

    /**
     * @param array<string, mixed> $user
     */
    public function generateRefreshToken(array $user): string
    {
        return $this->encode([
            'sub'  => (string) $user['id'],
            'type' => 'refresh',
        ], $this->refreshTtl);
    }

    public function decode(string $token): object
    {
        return JWT::decode($token, new Key($this->secret, 'HS256'));
    }

    public function accessTtl(): int
    {
        return $this->accessTtl;
    }

    /**
     * @param array<string, mixed> $claims
     */
    private function encode(array $claims, int $ttl): string
    {
        $now = time();

        return JWT::encode($claims + [
            'iss' => $this->issuer,
            'iat' => $now,
            'exp' => $now + $ttl,
        ], $this->secret, 'HS256');
    }
}
