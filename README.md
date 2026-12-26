# Roomies San Carlos

Plataforma para descubrir y publicar opciones de vivienda compartida en San Carlos, Costa Rica y sus alrededores. El proyecto está organizado como un monolito modular: Laravel expone la API y React/Vite entrega la interfaz.

## Estructura

```text
RoomSearch/
├── backend/                 # Laravel: API, dominio y persistencia
│   ├── src/                 # Módulos del monolito (Properties, Identity, Interests)
│   ├── app/                 # Transporte HTTP: controladores, requests, resources
│   └── .ai/rules/           # Decisiones y trampas del proyecto. Leelas antes de codear
├── frontend/                # React + Vite; interfaz en frontend/src/
├── docker/
│   ├── nginx/               # Reservado. Serviría el frontend en producción; ver su README
│   └── mysql/init/          # Scripts de inicialización de MySQL
├── docker-compose.yml       # MySQL local
└── README.md
```

> **No hay servidor web de producción todavía.** En desarrollo lo sirve
> Vite; en producción no hay nada configurado. Por eso la CSP de RNF-04
> y el HTTPS de RNF-06 siguen abiertos: las dos las emite el servidor
> que entrega el HTML, no Laravel. Ver
> [`docker/nginx/README.md`](docker/nginx/README.md).

## Arquitectura

Monolito modular con DDD ligero. Los módulos del backend viven en
`backend/src/`:

- `Properties`: alojamientos y publicaciones.
- `Identity`: usuarios y roles.
- `Interests`: solicitudes de contacto. *Pendiente.*

Los roles iniciales son `admin` (superusuario), `landlord` (arrendador) y `tenant` (inquilino).

La regla que decide qué va en cada lado: **las reglas de negocio van
en el módulo, el transporte HTTP va en `app/`**. Está explicado con
ejemplos en [`backend/.ai/rules/modulos.md`](backend/.ai/rules/modulos.md).

## Ramas

**`main` es la única rama activa.** Todo entra por pull request.

```
main
 └── feature/mi-cambio      <- se abre contra main, se borra al fusionar
```

Tres reglas, y las tres ha servido para algo:

1. **Nadie trabaja en `main`.** Ni para un fix de una línea.
2. **Una rama por PR**, y el PR se borra al fusionarse. Las ramas
   fusionadas no se quedan "por si acaso": si el código ya está en
   `main`, la rama es ruido, y el ruido entrena a la gente a ignorar
   las ramas.
3. **La rama se borra después de fusionar**, no antes. Una rama
   borrada con trabajo sin fusionar es trabajo perdido, y GitHub avisa
   30 días, que es tiempo de sobra para olvidarlo.

### Las ramas `Jeff`, `Nigel`, `Yeri` y `Producción`

`Jeff`, `Nigel` y `Yeri` **se borraron**. No eran punteros muertos:
formaban la línea vieja del repositorio, la de Laravel + Breeze +
SQLite, de la que salió `Producción`. Su contenido sobrevive ahí, así
que borrarlas no perdió nada.

`archivo/produccion` es la rama que **se conserva**. Contiene una
aplicación completa y distinta: Laravel con Breeze y sesiones por un
lado, un servidor Elysia con SQLite y un cliente React por otro. No se
fusionó nunca con `main` y no se va a fusionar.

Qué se trajo de ella y qué se descartó está escrito, con razones, en
[`backend/.ai/rules/port-produccion.md`](backend/.ai/rules/port-produccion.md).
Léelo **antes** de reabrirla.

## Reglas del proyecto

`backend/.ai/rules/` es la memoria del proyecto: decisiones ya
tomadas, trampas ya pisadas y convenciones que hay que seguir. No es
documentación, es guía de trabajo.

Empieza por [`backend/.ai/rules/index.md`](backend/.ai/rules/index.md).

Lo más importante que hay adentro: **las tres trampas de MySQL 8.4
que hacen fallar la búsqueda por radio en silencio**. Si las pisás sin
saber que existen, el mapa se queda vacío y ningún error avisa.

## Arranque

Requiere PHP 8.4, Composer, Node 20+, y Docker para MySQL.

### 1 · Base de datos

```powershell
docker compose up -d mysql
docker compose ps          # esperá a que diga healthy
```

MySQL 8.4 corre en el puerto **3308** y la base se llama `roomies`.

### 2 · Backend

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan migrate --seed     # siembra 19 inmuebles de San Carlos
php artisan serve --port=8001
```

`migrate --seed` es lo que hace que el mapa tenga algo que mostrar. Sin
datos se abre vacío y no hay forma de probar la búsqueda por radio.

### 3 · Frontend

```powershell
cd frontend
npm install
npm run dev
```

Abrí `http://localhost:5173`. El frontend llama a rutas relativas
(`/api/properties`) y Vite hace de proxy hacia `:8001`, así que en
desarrollo y en producción el código es el mismo y no hay CORS que
configurar.

### Variables de entorno

Además de la configuración de base de datos, estas variables importan:

| Variable | Para qué |
| --- | --- |
| `TRUSTED_PROXIES` | **Obligatoria en producción.** Sin ella, el rate limiting de RNF-05 se vuelve global detrás de un proxy |
| `CORS_ALLOWED_ORIGINS` | Solo si el frontend se sirve desde otro dominio |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Cliente OAuth web de Google; solo en el entorno del backend |
| `GOOGLE_REDIRECT_URI` | Debe coincidir exactamente con el URI autorizado en Google Cloud |
| `GOOGLE_FRONTEND_URL` | Origen al que vuelve el navegador después de Google |

Para desarrollo, autorizá `http://localhost:8001/api/auth/google/callback` como URI de redirección y usá `http://localhost:5173` como origen del frontend. El secreto de Google nunca debe incluirse en Git.

## Estado actual

- MySQL 8.4 en Docker, con el esquema completo de `properties`, la
  columna `POINT SRID 4326` **con índice espacial** y el dueño de cada
  publicación.
- API pública `GET /api/properties` con búsqueda por radio, filtros
  combinables, orden y rate limiting.
- Registro e inicio de sesión con Sanctum, y tres roles: `admin`,
  `landlord`, `tenant`.
- Verificación de correo y recuperación de contraseña, con enlace
  firmado, token de un solo uso y rate limiting.
- Publicar, editar, pausar, reanudar, marcar como alquilada y borrar.
  Lo publica un `landlord`; el estado lo fija el servidor y nace
  `pendiente`.
- Moderación: `approve` y `reject`, solo para `admin`. Es el único
  camino por el que un inmueble se vuelve visible.
- Frontend conectado a la API real para buscar, iniciar sesión, publicar y moderar. La pantalla inicial solicita acceso.
- Google OAuth usa Socialite y un código temporal de un solo uso para entregar el token de Sanctum al frontend.
- Tests: **209** en el backend contra MySQL real, no SQLite, y **68**
  en el frontend con Vitest.

### Cuentas de demostración

`php artisan migrate --seed` deja tres cuentas, una por rol, con la
contraseña `password`:

| Correo | Rol |
| --- | --- |
| `admin@roomies.test` | Administrador (aprueba publicaciones) |
| `landlord@roomies.test` | Arrendadora (publica) |
| `tenant@roomies.test` | Inquilino (busca) |

Al crear una cuenta se puede elegir entre buscar (`tenant`) y publicar (`landlord`). El registro público no permite crear administradores. Publicar requiere verificar el correo y los anuncios pasan por moderación.

### Lo que falta

- **Contacto funcional desde la ficha.** El botón de interés todavía no envía una solicitud al arrendador.
- **Favoritos persistentes.** El corazón se refleja en la pantalla actual, pero aún no se guarda en la cuenta.
- **Datos comparables más completos.** Depósito, disponibilidad y costos incluidos necesitan campos estructurados; ver [`docs/referencia-encuentra24.md`](docs/referencia-encuentra24.md).
