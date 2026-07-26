import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

    if (storedUser?.role) {
      setUser(storedUser);
    }

    fetch(`${import.meta.env.VITE_API_URL}/api/login/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Sesión inválida');
        }

        const data = await response.json();
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setError('Tu sesión expiró o no es válida.');
        navigate('/login', { replace: true });
      });
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-vh-100 bg-light p-4">
      <div className="container py-3">
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-4 p-lg-5">

            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
              <div>
                <h1 className="h3 mb-1">Bienvenido al panel de GeStore</h1>
                <p className="text-muted mb-0">
                  Gestiona usuarios, productos y disponibilidad desde una sola vista.
                </p>
              </div>

              <div className="d-flex gap-2 flex-wrap">

                <button
                  className="btn btn-outline-primary"
                  onClick={() => navigate('/products')}
                >
                  {user?.role === 'admin' || user?.role === 'user'
                    ? 'Gestionar productos'
                    : 'Ver productos'}
                </button>

                {user?.role === 'admin' && (
                  <button
                    className="btn btn-outline-primary"
                    onClick={() => navigate('/users')}
                  >
                    Gestionar usuarios
                  </button>
                )}

                <button
                  className="btn btn-outline-danger"
                  onClick={handleLogout}
                >
                  Cerrar sesión
                </button>

              </div>
            </div>

            {error && (
              <div className="alert alert-warning">
                {error}
              </div>
            )}

            {user ? (
              <>
                <div className="alert alert-success mb-4 rounded-3">
                  Sesión activa para <strong>{user.username}</strong>.
                </div>

                <div className="row g-3">

                  <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                      <div className="card-body">
                        <h5 className="card-title">Estado de acceso</h5>
                        <p className="card-text text-muted mb-0">
                          Tu sesión está protegida con JWT y solo se permite el acceso a áreas autorizadas.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                      <div className="card-body">
                        <h5 className="card-title">Rol actual</h5>
                        <p className="card-text text-muted mb-0">
                          {user.role}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                      <div className="card-body">
                        <h5 className="card-title">Acciones rápidas</h5>
                        <p className="card-text text-muted mb-0">
                          {user.role === 'admin'
                            ? 'Puedes administrar usuarios y productos.'
                            : user.role === 'user'
                              ? 'Puedes administrar el catálogo de productos.'
                              : 'Puedes consultar el catálogo de productos.'}
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </>
            ) : (
              <div className="text-muted">
                Cargando información...
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

console.log(user);

export default Dashboard;