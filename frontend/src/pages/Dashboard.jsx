import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { hoyISO } from '../utils/fecha.js';


function money(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function Dashboard({ onNavigate }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function cargarDashboard() {
    try {
      setLoading(true);
      setError('');
      const result = await api.get(`/dashboard?fecha=${fecha}`);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarDashboard();
  }, [fecha]);

  return (
    <div className="fade-in">
      <div className="simple-hero mb-3">
        <div>
          <p className="eyebrow">Sistema listo para usar</p>
          <h3>¿Qué quieres hacer hoy?</h3>
          <p>Usa estos botones grandes. Para vender en el día normal solo ocupas: cargar pan, vender y exportar reporte.</p>
        </div>
      </div>

      <div className="quick-actions mb-3">
        <button className="quick-card" type="button" onClick={() => onNavigate('jornada')}>
          <span className="quick-number">1</span>
          <strong>Cargar pan del día</strong>
          <small>Escribir cantidades iniciales.</small>
        </button>
        <button className="quick-card" type="button" onClick={() => onNavigate('ventas')}>
          <span className="quick-number">2</span>
          <strong>Registrar venta</strong>
          <small>Elegir cliente y tocar panes vendidos.</small>
        </button>
        <button className="quick-card" type="button" onClick={() => onNavigate('ventas')}>
          <span className="quick-number">3</span>
          <strong>Reporte / PDF</strong>
          <small>Ver ventas del día y descargar PDF.</small>
        </button>
        <button className="quick-card" type="button" onClick={() => onNavigate('historial')}>
          <span className="quick-number">4</span>
          <strong>Historial</strong>
          <small>Ver ventas guardadas de otros días.</small>
        </button>
      </div>

      <div className="card-panel mb-3">
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label big-label">Fecha</label>
            <input className="form-control big-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="col-md-3">
            <button className="btn btn-primary btn-lg w-100" onClick={cargarDashboard} disabled={loading} type="button">
              Actualizar
            </button>
          </div>
          <div className="col-md-5">
            <div className="mini-status big-status">Día de reparto: <strong>{data?.dia || '-'}</strong></div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger big-alert">{error}</div>}

      <div className="row g-3">
        <div className="col-md-3">
          <div className="stat-card">
            <span>Total vendido</span>
            <strong>{money(data?.total_vendido)}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Ventas hechas</span>
            <strong>{data?.cantidad_ventas || 0}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Pan cargado</span>
            <strong>{data?.productos_cargados || 0}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Pan restante</span>
            <strong>{data?.productos_restantes || 0}</strong>
          </div>
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-4">
          <div className="card-panel h-100">
            <h5>Clientes para visitar</h5>
            <p className="display-day">{data?.clientes_hoy || 0}</p>
            <p className="text-muted mb-0">Clientes programados para {data?.dia || 'este día'}.</p>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card-panel">
            <h5>Últimas ventas</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle big-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Total</th>
                    <th>Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.ventas_recientes || []).map((venta) => (
                    <tr key={venta.id_venta}>
                      <td>{venta.cliente}</td>
                      <td>{money(venta.total)}</td>
                      <td>{new Date(venta.fecha_hora).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                  {(!data?.ventas_recientes || data.ventas_recientes.length === 0) && (
                    <tr>
                      <td colSpan="3" className="text-muted text-center">No hay ventas registradas.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
