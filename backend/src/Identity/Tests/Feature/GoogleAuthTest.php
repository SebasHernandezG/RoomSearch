<?php

declare(strict_types=1);

namespace Modules\Identity\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;
use Modules\Identity\Models\User;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function indica_si_google_esta_configurado(): void
    {
        config()->set('services.google.client_id', null);
        config()->set('services.google.client_secret', null);

        $this->getJson('/api/auth/google/status')->assertOk()->assertJsonPath('enabled', false);

        config()->set('services.google.client_id', 'client-id');
        config()->set('services.google.client_secret', 'client-secret');

        $this->getJson('/api/auth/google/status')->assertOk()->assertJsonPath('enabled', true);
    }

    #[Test]
    public function inicia_google_con_estado_de_sesion_y_rol_elegido(): void
    {
        config()->set('services.google.client_id', 'client-id');
        config()->set('services.google.client_secret', 'client-secret');
        config()->set('services.google.redirect', 'http://localhost:8001/api/auth/google/callback');

        $response = $this->get('/api/auth/google/redirect?role=landlord');

        $response->assertStatus(302)->assertSessionHas('google_role', 'landlord');
        $location = (string) $response->headers->get('Location');
        $this->assertStringContainsString('accounts.google.com', $location);
        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $this->assertSame('http://localhost:8001/api/auth/google/callback', $query['redirect_uri']);
        $this->assertSame('es', $query['hl']);
        $this->assertNotEmpty($query['state']);
    }

    #[Test]
    public function el_codigo_de_intercambio_se_usa_una_sola_vez(): void
    {
        $user = User::factory()->tenant()->create();
        $code = str_repeat('a', 64);
        Cache::put('google-auth:'.$code, $user->getKey(), now()->addMinute());

        $this->postJson('/api/auth/google/exchange', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonStructure(['token']);

        $this->postJson('/api/auth/google/exchange', ['code' => $code])
            ->assertStatus(422);
    }

    #[Test]
    public function el_callback_crea_una_cuenta_del_tipo_elegido(): void
    {
        config()->set('services.google.frontend_url', 'http://localhost:5173');
        Socialite::fake('google', GoogleUser::fake([
            'id' => 'google-123',
            'name' => 'Ana Prueba',
            'email' => 'ana@prueba.test',
            'verified_email' => true,
        ]));

        $response = $this->withSession(['google_role' => 'landlord'])
            ->get('/api/auth/google/callback');

        $response->assertStatus(302);
        $this->assertDatabaseHas('users', [
            'email' => 'ana@prueba.test',
            'google_id' => 'google-123',
            'role' => 'landlord',
        ]);

        $this->assertNull(parse_url((string) $response->headers->get('Location'), PHP_URL_QUERY));
        parse_str((string) parse_url((string) $response->headers->get('Location'), PHP_URL_FRAGMENT), $fragment);
        $this->assertArrayHasKey('code', $fragment);
        $this->postJson('/api/auth/google/exchange', ['code' => $fragment['code']])
            ->assertOk()
            ->assertJsonPath('user.role', 'landlord');
    }
}
