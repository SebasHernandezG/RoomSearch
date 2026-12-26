<?php

declare(strict_types=1);

namespace Tests\Feature\Http\Middleware;

use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    #[Test]
    public function protege_las_respuestas_de_la_api_sin_activar_hsts_en_http_local(): void
    {
        $response = $this->getJson('/api/auth/google/status');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertHeaderMissing('Strict-Transport-Security');
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
    }

    #[Test]
    public function activa_hsts_solo_en_produccion_con_https(): void
    {
        $this->app->instance('env', 'production');

        $response = $this->getJson('https://localhost/api/auth/google/status');

        $response->assertOk()
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000');
    }
}
