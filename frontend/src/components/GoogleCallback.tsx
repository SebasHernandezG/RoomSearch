import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useSesion } from './SesionContexto';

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
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-paper px-4 text-center">
      <h1 className="text-h1">{error ? 'No pudimos iniciar sesión' : 'Conectando con Google'}</h1>
      {error ? (
        <>
          <p role="alert" className="text-body text-stone">
            {error}
          </p>
          <Link to="/entrar" className="rounded-md bg-forest px-5 py-3 font-semibold text-paper">
            Volver a entrar
          </Link>
        </>
      ) : (
        <p role="status" className="text-body text-stone">
          Un momento…
        </p>
      )}
    </main>
  );
}
