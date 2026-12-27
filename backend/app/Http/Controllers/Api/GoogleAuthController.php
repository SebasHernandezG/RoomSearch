<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Modules\Identity\Enums\UserRole;
use Modules\Identity\Models\User;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Throwable;

class GoogleAuthController extends Controller
{
    public function status(): JsonResponse
    {
        return response()->json([
            'enabled' => filled(config('services.google.client_id'))
                && filled(config('services.google.client_secret')),
        ]);
    }

    public function redirect(Request $request): RedirectResponse
    {
        abort_unless($this->configured(), 503, 'El acceso con Google aún no está configurado.');

        $role = $request->query('role') === UserRole::Landlord->value
            ? UserRole::Landlord->value
            : UserRole::Tenant->value;

        $request->session()->put('google_role', $role);

        return Socialite::driver('google')
            ->scopes(['openid', 'email', 'profile'])
            ->with(['hl' => 'es'])
            ->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        if ($request->filled('error')) {
            return $this->backToFrontend('cancelled');
        }

        try {
            $google = Socialite::driver('google')->user();
            $raw = $google->getRaw();
            $email = $google->getEmail();
            $googleId = $google->getId();

            if (! $email || ! $googleId || ! ($raw['verified_email'] ?? $raw['email_verified'] ?? false)) {
                return $this->backToFrontend('unverified');
            }

            $role = $request->session()->pull('google_role') === UserRole::Landlord->value
                ? UserRole::Landlord
                : UserRole::Tenant;

            $user = DB::transaction(function () use ($email, $googleId, $google, $role): User {
                $user = User::query()->where('google_id', $googleId)->first();

                if ($user) {
                    return $user;
                }

                $user = User::query()->where('email', Str::lower($email))->first();

                if ($user) {
                    abort_if($user->google_id !== null, 409, 'Esta cuenta ya está asociada a otro Google.');
                    $user->forceFill(['google_id' => $googleId, 'email_verified_at' => $user->email_verified_at ?? now()])->save();

                    return $user;
                }

                return User::create([
                    'name' => $google->getName() ?: Str::before($email, '@'),
                    'email' => Str::lower($email),
                    'password' => Str::random(64),
                    'role' => $role,
                    'google_id' => $googleId,
                    'email_verified_at' => now(),
                ]);
            });

            $ticket = Str::random(64);
            Cache::put('google-auth:'.$ticket, $user->getKey(), now()->addMinute());

            return redirect()->away($this->frontendUrl().'/auth/google/callback#code='.$ticket);
        } catch (Throwable $error) {
            Log::warning('Google OAuth callback failed', ['type' => $error::class]);

            return $this->backToFrontend('failed');
        }
    }

    public function exchange(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'size:64']]);
        $userId = Cache::pull('google-auth:'.$data['code']);

        if (! $userId || ! ($user = User::find($userId))) {
            return response()->json(['message' => 'El acceso con Google venció. Intentá de nuevo.'], 422);
        }

        return response()->json([
            'token' => $user->createToken('app')->plainTextToken,
            'user' => new UserResource($user),
        ]);
    }

    private function configured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
    }

    private function frontendUrl(): string
    {
        return rtrim((string) config('services.google.frontend_url'), '/');
    }

    private function backToFrontend(string $reason): RedirectResponse
    {
        return redirect()->away($this->frontendUrl().'/entrar?google_error='.$reason);
    }
}
