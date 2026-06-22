import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const emptyForm = { nombre: '', telefono: '', direccion: '', referencia: '', dias_visita: [] };

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editando, setEditando] = useState(null);
  const [filtroDia, setFiltroDia] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  async function cargarClientes() {
    try {
      setError('');
      const path = filtroDia ? `/clientes?dia=${encodeURIComponent(filtroDia)}` : '/clientes';
      const data = await api.get(path);
      setClientes(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    cargarClientes();
  }, [filtroDia]);

  function toggleDia(dia) {
    const existe = form.dias_visita.includes(dia);
    setForm({
      ...form,
      dias_visita: existe ? form.dias_visita.filter((d) => d !== dia) : [...form.dias_visita, dia]
    });
  }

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
        await api.put(`/clientes/${editando}`, form);
        setMensaje('Cliente actualizado correctamente.');
      } else {
        await api.post('/clientes', form);
        setMensaje('Cliente guardado correctamente.');
      }
      limpiar();
      cargarClientes();
    } catch (err) {
      setError(err.message);
    }
  }

  function editar(cliente) {
    setEditando(cliente.id_cliente);
    setForm({
      nombre: cliente.nombre,
      telefono: cliente.telefono || '',
      direccion: cliente.direccion || '',
      referencia: cliente.referencia || '',
      dias_visita: cliente.dias_visita || []
    });
  }

  async function eliminar(id) {
    if (!confirm('¿Seguro que deseas eliminar este cliente?')) return;
    try {
      await api.delete(`/clientes/${id}`);
      setMensaje('Cliente eliminado correctamente.');
      cargarClientes();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="row g-3 fade-in">
      <div className="col-lg-4">
        <div className="card-panel">
          <h5>{editando ? 'Actualizar cliente' : 'Nuevo cliente'}</h5>
          <form onSubmit={guardar}>
            <div className="mb-3">
              <label className="form-label">Nombre</label>
              <input className="form-control" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Teléfono</label>
              <input className="form-control" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label">Dirección</label>
              <textarea className="form-control" rows="2" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label">Referencia</label>
              <textarea className="form-control" rows="2" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label">Días de visita</label>
              <div className="days-grid">
                {DIAS.map((dia) => (
                  <label key={dia} className="day-check">
                    <input type="checkbox" checked={form.dias_visita.includes(dia)} onChange={() => toggleDia(dia)} />
                    <span>{dia}</span>
                  </label>
                ))}
              </div>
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
        <div className="card-panel mb-3">
          <div className="row align-items-end g-3">
            <div className="col-md-5">
              <label className="form-label">Filtrar por día</label>
              <select className="form-select" value={filtroDia} onChange={(e) => setFiltroDia(e.target.value)}>
                <option value="">Todos</option>
                {DIAS.map((dia) => <option key={dia} value={dia}>{dia}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="card-panel">
          <h5>Clientes registrados</h5>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Teléfono</th>
                  <th>Días</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id_cliente}>
                    <td>
                      <strong>{cliente.nombre}</strong>
                      <div className="text-muted small">{cliente.direccion || 'Sin dirección'}</div>
                    </td>
                    <td>{cliente.telefono || '-'}</td>
                    <td>
                      {(cliente.dias_visita || []).map((dia) => <span className="badge text-bg-light me-1" key={dia}>{dia}</span>)}
                    </td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editar(cliente)}>Editar</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => eliminar(cliente.id_cliente)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                {clientes.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center text-muted">No hay clientes registrados.</td>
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

export default Clientes;
