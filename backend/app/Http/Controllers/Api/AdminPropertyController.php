<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ModerationResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Modules\Properties\Enums\PropertyStatus;
use Modules\Properties\Models\Property;

/** Lista publicaciones para moderacion administrativa. */
class AdminPropertyController extends Controller
{
    /** Muestra las pendientes por defecto; permite filtrar por estado. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $estado = $this->estadoPedido($request);

        $consulta = Property::query()
            // ModerationResource incluye los datos del dueno.
            ->with('dueno')
            ->orderBy('created_at');

        if ($estado !== null) {
            $consulta->where('status', $estado);
        }

        return ModerationResource::collection($consulta->paginate(24));
    }

    /** Sin parametro usa pendientes; un estado no reconocido no aplica filtro. */
    private function estadoPedido(Request $request): ?PropertyStatus
    {
        $pedido = $request->query('status');

        if ($pedido === null || $pedido === '') {
            return PropertyStatus::Pendiente;
        }

        return PropertyStatus::tryFrom($pedido);
    }
}
