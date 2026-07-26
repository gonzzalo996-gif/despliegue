import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

function Products() {
    const [products, setProducts] = useState([]);
    const [form, setForm] = useState({ id: null, name: '', description: '', category: 'General', price: '', stock: '' });
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const storedUser = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);
    const canManage = storedUser?.role === 'admin' || storedUser?.role === 'user';

    function loadProducts() {
        fetch(`${import.meta.env.VITE_API_URL}/api/products`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
            .then(async (response) => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.message || 'No se pudieron cargar los productos');
                setProducts(data);
            })
            .catch((err) => {
                setError(err.message || 'No se pudieron cargar los productos');
            });
    }

    useEffect(() => {
        if (!token) {
            navigate('/login', { replace: true });
            return;
        }

        loadProducts();
    }, [token, navigate]);

    async function saveProduct(event) {
        event.preventDefault();


        if (!canManage) {
            setError('No tienes permisos para gestionar productos.');
            return;
        }

        setLoading(true);
        setError('');

        const method = form.id ? 'PUT' : 'POST';
        const url = form.id ? `${import.meta.env.VITE_API_URL}/api/products/${form.id}` : `${import.meta.env.VITE_API_URL}/api/products`;

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: form.name,
                    description: form.description,
                    category: form.category,
                    price: form.price,
                    stock: form.stock
                })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || 'No se pudo guardar el producto');
            setShowModal(false);
            setForm({ id: null, name: '', description: '', category: 'General', price: '', stock: '' });
            loadProducts();
        } catch (err) {
            setError(err.message || 'Error al guardar');
        } finally {
            setLoading(false);
        }
    }

    async function deleteProduct(id) {

        if (!canManage) {
            setError('No tienes permisos para gestionar productos.');
            return;
        }
        if (!window.confirm('¿Deseas eliminar este producto?')) return;

        setLoading(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/products/${id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || 'No se pudo eliminar');
            loadProducts();
        } catch (err) {
            setError(err.message || 'Error al eliminar');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-vh-100 bg-light p-4">
            <div className="container py-3">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h2 className="h3 mb-1">Catálogo de productos</h2>
                        <p className="text-muted mb-0">
                            {canManage
                                ? 'Consulta la disponibilidad y gestiona el inventario de la tienda.'
                                : 'Consulta la disponibilidad de los productos de la tienda.'}
                        </p>
                        <div className="d-flex gap-2">
                            <button className="btn btn-outline-secondary" onClick={() => navigate('/dashboard')}>Volver</button>
                            {canManage ? (
                                <button className="btn btn-primary" onClick={() => setShowModal(true)}>Nuevo producto</button>
                            ) : null}
                        </div>
                    </div>
                </div>

                    {error ? <div className="alert alert-danger">{error}</div> : null}

                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <table className="table table-hover align-middle">
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th>Categoría</th>
                                            <th>Precio</th>
                                            <th>Disponibilidad</th>
                                            {canManage ? <th>Acciones</th> : null}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map((product) => (
                                            <tr key={product.id}>
                                                <td>
                                                    <div className="fw-semibold">{product.name}</div>
                                                    <div className="text-muted small">{product.description}</div>
                                                </td>
                                                <td>{product.category}</td>
                                                <td>${Number(product.price).toFixed(2)}</td>
                                                <td>
                                                    <span className={`badge ${product.stock > 0 ? 'bg-success-subtle text-success-emphasis' : 'bg-danger-subtle text-danger-emphasis'}`}>
                                                        {product.stock > 0 ? `En stock (${product.stock})` : 'Agotado'}
                                                    </span>
                                                </td>
                                                {canManage ? (
                                                    <td>
                                                        <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => {
                                                            setForm({
                                                                id: product.id,
                                                                name: product.name,
                                                                description: product.description,
                                                                category: product.category,
                                                                price: product.price,
                                                                stock: product.stock
                                                            });
                                                            setShowModal(true);
                                                        }}>
                                                            Editar
                                                        </button>
                                                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteProduct(product.id)}>
                                                            Eliminar
                                                        </button>
                                                    </td>
                                                ) : null}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
<div>
                {showModal ? (
                    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
                        <div className="modal-dialog">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">{form.id ? 'Editar producto' : 'Crear producto'}</h5>
                                    <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                                </div>
                                <form onSubmit={saveProduct}>
                                    <div className="modal-body">
                                        <div className="mb-3">
                                            <label className="form-label">Nombre</label>
                                            <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label">Descripción</label>
                                            <textarea className="form-control" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label">Categoría</label>
                                            <input className="form-control" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
                                        </div>
                                        <div className="row g-3">
                                            <div className="col-md-6">
                                                <label className="form-label">Precio</label>
                                                <input className="form-control" type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label">Stock</label>
                                                <input className="form-control" type="number" min="0" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                                        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Guardando...' : 'Guardar'}</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

export default Products;
