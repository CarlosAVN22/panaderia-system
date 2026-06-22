import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const emptyForm = { nombre: '', precio: '', categoria: '' };

function Productos() {
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editando, setEditando] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function cargarProductos() {
    try {
      setError('');
      const data = await api.get('/productos');
      setProductos(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    cargarProductos();
  }, []);

  function limpiar() {
    setForm(emptyForm);
    setEditando(null);
  }

  async function guardar(e) {
    e.preventDefault();
    try {
      setMensaje('');
      setError('');
      if (editando) {
        await api.put(`/productos/${editando}`, form);
        setMensaje('Producto actualizado correctamente.');
      } else {
        await api.post('/productos', form);
        setMensaje('Producto guardado correctamente.');
      }
      limpiar();
      cargarProductos();
    } catch (err) {
      setError(err.message);
    }
  }

  function editar(producto) {
    setEditando(producto.id_producto);
    setForm({
      nombre: producto.nombre,
      precio: producto.precio,
      categoria: producto.categoria || ''
    });
  }

  async function eliminar(id) {
    if (!confirm('¿Seguro que deseas eliminar este producto?')) return;
    try {
      await api.delete(`/productos/${id}`);
      setMensaje('Producto eliminado correctamente.');
      cargarProductos();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="row g-3 fade-in">
      <div className="col-lg-4">
        <div className="card-panel">
          <h5>{editando ? 'Actualizar producto' : 'Nuevo producto'}</h5>
          <form onSubmit={guardar}>
            <div className="mb-3">
              <label className="form-label">Nombre del pan</label>
              <input className="form-control" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Precio</label>
              <input className="form-control" type="number" min="0" step="0.01" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Categoría</label>
              <input className="form-control" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} placeholder="Pan dulce, salado, especial..." />
            </div>
            <div className="d-flex gap-2">
              <button className="btn btn-primary" type="submit">{editando ? 'Actualizar' : 'Guardar'}</button>
              {editando && <button className="btn btn-outline-secondary" type="button" onClick={limpiar}>Cancelar</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="col-lg-8">
        {mensaje && <div className="alert alert-success">{mensaje}</div>}
        {error && <div className="alert alert-danger">{error}</div>}
        <div className="card-panel">
          <h5>Lista de productos</h5>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((producto) => (
                  <tr key={producto.id_producto}>
                    <td>{producto.nombre}</td>
                    <td>{producto.categoria || '-'}</td>
                    <td>${Number(producto.precio).toFixed(2)}</td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editar(producto)}>Editar</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => eliminar(producto.id_producto)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                {productos.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center text-muted">No hay productos registrados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Productos;
