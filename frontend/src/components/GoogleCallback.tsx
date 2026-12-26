import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useSesion } from './SesionContexto';
import Logo from './Logo';

export default function GoogleCallback() {
  const { completarGoogle } = useSesion();
  const navigate = useNavigate();
  const iniciado = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;

    const code = new URLSearchParams(window.location.hash.slice(1)).get('code');
    window.history.replaceState(null, '', window.location.pathname);
    if (!code) {
      setError('No recibimos la confirmación de Google. Intentá de nuevo.');
      return;
    }

    void completarGoogle(code)
      .then(() => {
        const destino = sessionStorage.getItem('roomies.auth.returnTo') || '/';
        sessionStorage.removeItem('roomies.auth.returnTo');
        navigate(destino.startsWith('/') && !destino.startsWith('//') ? destino : '/', {
          replace: true,
        });
      })
      .catch(() => setError('No pudimos completar el acceso con Google. Intentá de nuevo.'));
  }, [completarGoogle, navigate]);

  return (
    <main className="flex min-h-dvh flex-col bg-paper px-6 py-7 text-center md:px-10 md:py-10">
      <header className="flex justify-center md:justify-start">
        <Logo conNombre />
      </header>

      <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center pb-14">
        <div className={`ds-google-callback-mark ${error ? 'is-error' : ''}`} aria-hidden="true">
          <img src="/google-g.png" alt="" width="28" height="28" className="h-7 w-7" />
        </div>
        <h1 className="mt-10 text-[2rem] leading-tight font-bold tracking-[-0.03em] text-ink md:text-[2.5rem]">
          {error ? 'No pudimos iniciar sesión' : 'Conectando con Google'}
        </h1>
        {error ? (
          <>
            <p role="alert" className="mt-3 max-w-[32ch] text-body text-stone">
              {error}
            </p>
            <Link
              to="/entrar"
              className="mt-8 inline-flex min-h-12 items-center justify-center rounded-md bg-forest px-6 text-body font-semibold text-paper transition-colors hover:bg-leaf"
            >
              Volver a entrar
            </Link>
          </>
        ) : (
          <p role="status" className="mt-3 text-body text-stone">
            Estamos preparando tu cuenta. Un momento…
          </p>
        )}
      </section>

      <p className="text-small text-stone">Roomies San Carlos · Vivienda en San Carlos</p>
    </main>
  );
}
