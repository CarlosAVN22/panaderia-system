import React, { useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '../services/api.js';
import { hoyISO, fechaLegible } from '../utils/fecha.js';

function money(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function Historial({ onNavigate }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [resumen, setResumen] = useState(null);
  const [ventas, setVentas] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function cargarHistorial() {
    try {
      setLoading(true);
      setError('');
      const [dashboardData, ventasData] = await Promise.all([
        api.get(`/dashboard?fecha=${fecha}`),
        api.get(`/ventas?fecha=${fecha}`)
      ]);
      setResumen(dashboardData);
      setVentas(ventasData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarHistorial();
  }, [fecha]);

  function descargarPDF() {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Reporte de ventas - Panadería', 14, 18);
    doc.setFontSize(11);
    doc.text(`Fecha: ${fechaLegible(fecha)}`, 14, 27);
    doc.text(`Total vendido: ${money(resumen?.total_vendido)}`, 14, 35);
    doc.text(`Ventas registradas: ${resumen?.cantidad_ventas || 0}`, 14, 43);

    const rows = ventas.map((venta) => [
      venta.cliente,
      venta.detalles.map((d) => `${d.producto} x${d.cantidad}`).join(', '),
      money(venta.total),
      new Date(venta.fecha_hora).toLocaleTimeString()
    ]);

    autoTable(doc, {
      head: [['Cliente', 'Productos', 'Total', 'Hora']],
      body: rows.length ? rows : [['Sin ventas', '-', '$0.00', '-']],
      startY: 52,
      styles: { fontSize: 9 }
    });

    doc.save(`historial-panaderia-${fecha}.pdf`);
  }

  return (
    <div className="fade-in">
      <div className="simple-hero mb-3">
        <div>
          <p className="eyebrow">Historial guardado</p>
          <h3>Ver ventas de días anteriores</h3>
          <p>Elige una fecha para revisar cuánto se vendió, qué clientes compraron y descargar el PDF.</p>
        </div>
      </div>

      <div className="card-panel mb-3">
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label big-label">Fecha a revisar</label>
            <input className="form-control big-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="col-md-3">
            <button className="btn btn-primary btn-lg w-100" onClick={cargarHistorial} disabled={loading} type="button">
              Buscar
            </button>
          </div>
          <div className="col-md-3">
            <button className="btn btn-outline-primary btn-lg w-100" onClick={() => setFecha(hoyISO())} type="button">
              Ver hoy
            </button>
          </div>
          <div className="col-md-2">
            <button className="btn btn-success btn-lg w-100" onClick={descargarPDF} type="button">
              PDF
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger big-alert">{error}</div>}

      <div className="row g-3 mb-3">
        <div className="col-md-3">
          <div className="stat-card">
            <span>Fecha</span>
            <strong style={{ fontSize: 22 }}>{fecha}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Total vendido</span>
            <strong>{money(resumen?.total_vendido)}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Ventas hechas</span>
            <strong>{resumen?.cantidad_ventas || 0}</strong>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <span>Pan restante</span>
            <strong>{resumen?.productos_restantes || 0}</strong>
          </div>
        </div>
      </div>

      <div className="card-panel">
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <div>
            <h5 className="mb-1">Ventas de {fechaLegible(fecha)}</h5>
            <p className="text-muted mb-0">Estos registros quedan guardados aunque cambie el día.</p>
          </div>
          <button className="btn btn-secondary btn-lg" type="button" onClick={() => onNavigate('ventas')}>
            Ir a vender
          </button>
        </div>

        <div className="sales-list">
          {ventas.map((venta) => (
            <div className="sale-row" key={venta.id_venta}>
              <div>
                <strong>{venta.cliente}</strong>
                <small>{venta.detalles.map((d) => `${d.producto} x${d.cantidad}`).join(' · ')}</small>
              </div>
              <div className="text-end">
                <strong>{money(venta.total)}</strong>
                <small>{new Date(venta.fecha_hora).toLocaleTimeString()}</small>
              </div>
            </div>
          ))}
          {ventas.length === 0 && (
            <div className="empty-state">
              <h4>No hay ventas en esta fecha</h4>
              <p>Cuando registres ventas en ese día, aparecerán aquí automáticamente.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Historial;
