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

  useEffect(() => {
    void googleHabilitado().then(setGoogleDisponible);
  }, []);

  const destino = (location.state as { from?: string } | null)?.from ?? '/';

  function irConGoogle() {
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
    <main className="ds-auth-page grid min-h-dvh lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <aside className="ds-auth-story flex flex-col justify-between px-6 py-7 text-paper md:px-10 md:py-10 lg:min-h-dvh lg:px-14">
        <Logo conNombre tono="blanco" />
        <div className="my-8 max-w-xl lg:my-0">
          <h1 className="text-[2.2rem] leading-[1.08] font-bold tracking-[-0.035em] text-paper md:text-[3.5rem]">
            Encontrá tu lugar en San Carlos.
          </h1>
          <p className="mt-4 max-w-[42ch] text-body text-paper/85">
            Buscá en el mapa, compará alquileres y descubrí opciones para vos.
          </p>
        </div>
        <p className="hidden text-small text-paper/70 lg:block">
          Vivienda en San Carlos, Costa Rica
        </p>
      </aside>

      <div className="flex items-center justify-center px-4 py-9 md:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h2 className="text-[1.75rem] leading-tight font-bold tracking-[-0.025em] text-ink">
              {copy.titulo}
            </h2>
            <p className="mt-1 text-small text-stone">
              {modo === 'entrar'
                ? 'Ingresá con tu cuenta para buscar o publicar.'
                : 'Elegí cómo querés usar Roomies.'}
            </p>
          </div>

          {creado ? (
            <section
              role="status"
              aria-live="polite"
              className="flex flex-col gap-4 rounded-lg border border-line bg-white p-6 shadow-sm"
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
               * El nombre accesible viene del titulo.
               *
               * Sin `aria-labelledby`, el `<form>` no expone rol `form` y
               * desaparece de la lista de formularios del lector de
               * pantalla: en una pagina con el de acceso y el de
               * publicacion no hay forma de saltar de uno al otro.
               */
              aria-labelledby={idTitulo}
              onSubmit={enviar}
              noValidate
              className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow-md"
            >
              <h3 id={idTitulo} className="sr-only">
                {copy.titulo}
              </h3>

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
                    className="flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-edge bg-white px-4 text-body font-semibold text-ink transition-colors hover:bg-sand"
                  >
                    <span aria-hidden="true" className="text-[1.3rem] font-bold text-leaf">
                      G
                    </span>
                    Continuar con Google
                  </button>
                  <p className="text-center text-small text-stone">o con tu correo</p>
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
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-5 text-body font-semibold text-paper transition-colors duration-200 hover:bg-leaf disabled:cursor-progress disabled:opacity-70 motion-reduce:transition-none"
              >
                {enviando ? 'Un momento…' : copy.accion}
              </button>

              <p className="text-center text-small text-stone">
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
      </div>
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
    <div className="flex flex-col gap-1">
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
        className={`min-h-11 rounded-md border bg-paper px-3 text-body text-ink transition-colors duration-200 ${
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
