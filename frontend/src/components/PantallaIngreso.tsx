/**
 * Entrar y crear cuenta. RF-1.1.
 *
 * Es la pantalla que faltaba: la API de registro, login y
 * verificacion existe desde RF-1.1, pero no habia forma de usarla
 * desde el navegador. Sin esta pantalla, publicar es imposible --
 * el formulario de DS-8 va detras de una sesion.
 *
 * Son dos modos en un solo componente porque comparten la mitad de la
 * pantalla: los mismos campos, el mismo manejo de errores y el mismo
 * marco. Separarlas duplicaria las tres cosas para cambiar un boton.
 */

import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { MICROCOPY } from '../lib/microcopy';
import { erroresPorCampo, googleHabilitado, type RolCuenta } from '../lib/sesion';
import { useSesion } from './SesionContexto';
import Logo from './Logo';

type Modo = 'entrar' | 'registro';

export default function PantallaIngreso({ modo: inicial }: { modo: Modo }) {
  const { entrar, crearCuenta } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();

  const [modo, setModo] = useState<Modo>(inicial);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [general, setGeneral] = useState<string | null>(null);
  const [creado, setCreado] = useState(false);
  const [sinConfirmar, setSinConfirmar] = useState(false);
  const [role, setRole] = useState<RolCuenta>('tenant');
  const [googleDisponible, setGoogleDisponible] = useState(false);
  const [abriendoGoogle, setAbriendoGoogle] = useState(false);

  useEffect(() => {
    void googleHabilitado().then(setGoogleDisponible);
  }, []);

  useEffect(() => {
    const alVolver = () => setAbriendoGoogle(false);
    window.addEventListener('pageshow', alVolver);
    return () => window.removeEventListener('pageshow', alVolver);
  }, []);

  const destino = (location.state as { from?: string } | null)?.from ?? '/';

  function irConGoogle() {
    setAbriendoGoogle(true);
    sessionStorage.setItem('roomies.auth.returnTo', destino);
    window.location.assign(
      `/api/auth/google/redirect?role=${modo === 'registro' ? role : 'tenant'}`,
    );
  }

  /*
   * El ultimo error va en un ref y no en estado.
   *
   * Los errores por campo del 422 hay que leerlos **despues** de que
   * la peticion fallo, y guardarlos en estado provocaria un render por
   * si solo... y ese render es justamente el que dispara la lectura,
   * asi que el propio render tendria que volver a pedirlo. Un ref
   * guarda el valor sin ese rodeo.
   */
  const ultimoError = useRef<unknown>(null);

  const errores = erroresPorCampo(ultimoError.current);

  const ids = {
    nombre: useId(),
    correo: useId(),
    contrasena: useId(),
  };

  async function enviar(evento: FormEvent) {
    evento.preventDefault();

    if (enviando) return;

    setEnviando(true);
    setGeneral(null);
    ultimoError.current = null;

    try {
      if (modo === 'entrar') {
        await entrar(correo, contrasena);
        navigate(destino, { replace: true });
        return;
      }

      const resultado = await crearCuenta(nombre, correo, contrasena, role);

      setCreado(true);
      setSinConfirmar(resultado.necesitaConfirmarCorreo);
    } catch (error) {
      ultimoError.current = error;

      const porCampo = erroresPorCampo(error);

      // Si el backend no marco ningun campo, el problema es general.
      if (Object.keys(porCampo).length === 0) {
        setGeneral((error as Error).message || MICROCOPY.sesion.errores.generico);
      }
    } finally {
      setEnviando(false);
    }
  }

  /*
   * El texto del modo actual, aplanado.
   *
   * `MICROCOPY.sesion.entrar` y `.registro` unionados dan un tipo que
   * no tiene las claves de los dos, y `copy.nombre` no compila. Aplanar
   * aqui deja una sola forma de leer el texto y hace imposible el error
   * de usar una clave del modo contrario.
   */
  const idTitulo = useId();

  const copy = {
    titulo: modo === 'entrar' ? MICROCOPY.sesion.entrar.titulo : MICROCOPY.sesion.registro.titulo,
    accion: modo === 'entrar' ? MICROCOPY.sesion.entrar.accion : MICROCOPY.sesion.registro.accion,
    nombre: MICROCOPY.sesion.registro.nombre,
    correo: MICROCOPY.sesion.registro.correo,
    contrasena:
      modo === 'entrar' ? MICROCOPY.sesion.entrar.contrasena : MICROCOPY.sesion.registro.contrasena,
    ayudaContrasena: MICROCOPY.sesion.registro.ayudaContrasena,
    pregunta:
      modo === 'entrar' ? MICROCOPY.sesion.entrar.noTengo : MICROCOPY.sesion.registro.yaTengo,
    alterno: modo === 'entrar' ? MICROCOPY.sesion.entrar.crear : MICROCOPY.sesion.registro.entrar,
  };

  return (
    <main className="ds-auth-page grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="ds-auth-story relative isolate flex min-h-[13rem] flex-col justify-between overflow-hidden px-6 py-6 text-paper md:px-10 md:py-9 lg:min-h-dvh lg:px-14 lg:py-11">
        <svg
          className="ds-auth-map-art pointer-events-none absolute inset-y-0 right-0 h-full w-auto"
          viewBox="0 0 620 720"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M-34 112C80 136 109 69 220 102c106 32 143 121 279 86 58-15 91-50 156-43M-22 287c105-44 163-12 231 21 115 55 174-45 277-19 70 18 96 62 162 67M8 520c94-33 144-105 260-79 94 21 123 91 234 53 64-22 105-13 163 19"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M144-32c-49 109-20 180 38 248 65 76 10 133-30 212-39 75-23 168 27 324M420-25c-67 97-66 170-15 251 44 71 39 132-15 203-51 67-27 163 29 313"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="405" cy="288" r="108" stroke="currentColor" strokeWidth="2" />
          <circle cx="405" cy="288" r="63" stroke="currentColor" strokeWidth="2" />
          <circle cx="405" cy="288" r="15" fill="#F4A261" />
          <circle cx="405" cy="288" r="5" fill="#193B2D" />
        </svg>

        <Logo conNombre tono="blanco" className="relative z-10" />
        <div className="relative z-10 my-7 max-w-xl lg:my-auto">
          <h1 className="max-w-[12ch] text-[2.2rem] leading-[1.07] font-bold tracking-[-0.035em] text-paper md:text-[3.8rem]">
            Encontrá tu lugar en San Carlos.
          </h1>
          <p className="mt-5 hidden max-w-[38ch] text-body text-paper/85 lg:block">
            Buscá en el mapa, compará alquileres y descubrí opciones para vos.
          </p>
        </div>
        <p className="relative z-10 hidden text-small text-paper/75 lg:block">
          Vivienda en San Carlos, Costa Rica
        </p>
      </aside>

      <section className="ds-auth-content flex items-center justify-center px-6 py-10 md:px-10 lg:px-16">
        <div className="w-full max-w-[27rem]">
          <div className="mb-8">
            <h2
              id={idTitulo}
              className="text-[2rem] leading-tight font-bold tracking-[-0.03em] text-ink md:text-[2.35rem]"
            >
              {copy.titulo}
            </h2>
            <p className="mt-2 text-body text-stone">
              {modo === 'entrar'
                ? 'Ingresá con tu cuenta para buscar o publicar.'
                : 'Elegí cómo querés usar Roomies.'}
            </p>
          </div>

          {creado ? (
            <section
              role="status"
              aria-live="polite"
              className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow-md"
            >
              <h3 className="text-h2">{MICROCOPY.sesion.creado.titulo}</h3>

              <p className="text-body text-stone">{MICROCOPY.sesion.creado.cuerpo}</p>

              {sinConfirmar && (
                <p className="rounded-md bg-sun/25 px-3 py-2 text-small text-ink">
                  {MICROCOPY.sesion.creado.sinConfirmar}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  setCreado(false);
                  navigate(role === 'landlord' ? '/publicar' : '/', { replace: true });
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-line bg-paper px-5 text-body font-semibold text-leaf transition-colors duration-200 hover:bg-sand motion-reduce:transition-none"
              >
                Continuar
              </button>
            </section>
          ) : (
            <form
              /*
               * El nombre accesible viene del titulo visible.
               *
               * Sin `aria-labelledby`, el `<form>` no expone rol `form` y
               * desaparece de la lista de formularios del lector de
               * pantalla: en una pagina con el de acceso y el de
               * publicacion no hay forma de saltar de uno al otro.
               */
              aria-labelledby={idTitulo}
              onSubmit={enviar}
              noValidate
              className="flex flex-col gap-5"
            >
              {/*
            `role="alert"` y no `aria-live`: este resumen aparece al
            enviar, y es justo el aviso que debe interrumpir. DS-10 lo
            pide asi.
          */}
              {general && (
                <div
                  role="alert"
                  className="rounded-md border border-alert bg-clay/10 px-3 py-2 text-small text-ink"
                >
                  {general}
                </div>
              )}

              {new URLSearchParams(location.search).has('google_error') && (
                <p role="alert" className="rounded-md bg-clay/10 px-3 py-2 text-small text-ink">
                  No pudimos completar el acceso con Google. Intentá de nuevo.
                </p>
              )}

              {modo === 'registro' && (
                <fieldset>
                  <legend className="mb-2 text-small font-semibold text-ink">
                    Quiero usar Roomies para
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['tenant', 'Buscar vivienda'],
                        ['landlord', 'Publicar vivienda'],
                      ] as const
                    ).map(([valor, etiqueta]) => (
                      <button
                        key={valor}
                        type="button"
                        aria-pressed={role === valor}
                        onClick={() => setRole(valor)}
                        className={`min-h-16 rounded-md border px-3 text-left text-small font-semibold transition-colors duration-200 ${role === valor ? 'border-forest bg-forest text-paper' : 'border-edge bg-paper text-ink hover:border-forest'}`}
                      >
                        {etiqueta}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {googleDisponible && (
                <>
                  <button
                    type="button"
                    onClick={irConGoogle}
                    disabled={abriendoGoogle}
                    className="ds-google-button grid min-h-13 w-full grid-cols-[1.25rem_1fr_1.25rem] items-center gap-3 px-4 text-small font-semibold disabled:cursor-progress disabled:opacity-70"
                  >
                    <img
                      src="/google-g.png"
                      alt=""
                      width="20"
                      height="20"
                      className="h-5 w-5 object-contain"
                    />
                    <span>{abriendoGoogle ? 'Abriendo Google…' : 'Continuar con Google'}</span>
                    <span aria-hidden="true" />
                  </button>
                  <div className="ds-auth-divider text-small text-stone">
                    <span>o con tu correo</span>
                  </div>
                </>
              )}

              {modo === 'registro' && (
                <Campo
                  id={ids.nombre}
                  etiqueta={copy.nombre}
                  tipo="text"
                  autoComplete="name"
                  valor={nombre}
                  errores={errores.name}
                  onChange={setNombre}
                />
              )}

              <Campo
                id={ids.correo}
                etiqueta={copy.correo}
                tipo="email"
                autoComplete="email"
                valor={correo}
                errores={errores.email}
                onChange={setCorreo}
              />

              <Campo
                id={ids.contrasena}
                etiqueta={copy.contrasena}
                tipo="password"
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                valor={contrasena}
                errores={errores.password}
                ayuda={modo === 'registro' ? copy.ayudaContrasena : undefined}
                onChange={setContrasena}
              />

              <button
                type="submit"
                disabled={enviando}
                className="ds-auth-submit inline-flex min-h-13 items-center justify-center gap-3 rounded-md bg-forest px-5 text-body font-semibold text-paper transition-colors duration-200 hover:bg-leaf disabled:cursor-progress disabled:opacity-70 motion-reduce:transition-none"
              >
                {enviando && <span aria-hidden="true" className="ds-auth-button-spinner" />}
                {enviando ? 'Un momento…' : copy.accion}
              </button>

              <p className="border-t border-line pt-4 text-center text-small text-stone">
                {copy.pregunta}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setModo(modo === 'entrar' ? 'registro' : 'entrar');
                    setGeneral(null);
                    ultimoError.current = null;
                  }}
                  className="inline-flex min-h-11 items-center font-semibold text-leaf underline underline-offset-4"
                >
                  {copy.alterno}
                </button>
              </p>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

/**
 * Un campo con su error debajo y enlazado por `aria-describedby`.
 *
 * DS-10 lo pide explicito: el error tiene que estar **asociado** al
 * campo, no ser un color al lado. Un lector de pantalla lee la
 * etiqueta y el valor; si el error no esta enlazado, no lo lee nunca.
 *
 * El texto del error va en `ink`, NO en `clay`. `clay` da 2,6:1 sobre
 * `paper` y AA pide 4,5:1 para texto normal -- la propia regla de
 * `Estado.tsx` dice que `clay` es para superficies grandes o
 * decorativas, no para texto. El aviso se marca por el fondo y el
 * borde, que si pueden ser `clay`.
 *
 * Y **no** se quita el `outline`: `base.css` ya define el anillo de
 * foco de 3 px con `outline`, y un `outline-none` con un anillo
 * propio lo reemplazaria por uno que no cumple el criterio.
 */
function Campo({
  id,
  etiqueta,
  tipo,
  autoComplete,
  valor,
  errores,
  ayuda,
  onChange,
}: {
  id: string;
  etiqueta: string;
  tipo: 'text' | 'email' | 'password';
  autoComplete: string;
  valor: string;
  errores?: string[];
  ayuda?: string;
  onChange: (valor: string) => void;
}) {
  const idError = `${id}-error`;
  const idAyuda = `${id}-ayuda`;
  const error = errores?.[0];

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-small font-semibold text-ink">
        {etiqueta}
      </label>

      <input
        id={id}
        name={id}
        type={tipo}
        autoComplete={autoComplete}
        value={valor}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [error ? idError : null, ayuda ? idAyuda : null].filter(Boolean).join(' ') || undefined
        }
        onChange={(evento) => onChange(evento.target.value)}
        className={`ds-auth-input min-h-13 rounded-md border bg-white px-4 text-body text-ink transition-colors duration-200 ${
          error ? 'border-alert' : 'border-edge'
        }`}
      />

      {ayuda && (
        <p id={idAyuda} className="text-caption text-stone">
          {ayuda}
        </p>
      )}

      {error && (
        <p id={idError} className="text-caption text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
