import React, { useEffect, useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '../services/api.js';
import { hoyISO } from '../utils/fecha.js';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];


function diaDeFecha(fecha) {
  return DIAS[new Date(`${fecha}T00:00:00`).getDay()];
}

function money(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function Ventas({ onNavigate }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [jornada, setJornada] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [inventario, setInventario] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [idCliente, setIdCliente] = useState('');
  const [items, setItems] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const dia = useMemo(() => diaDeFecha(fecha), [fecha]);
  const clienteSeleccionado = clientes.find((cliente) => Number(cliente.id_cliente) === Number(idCliente));
  const totalVenta = items.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const totalVendidoDia = ventas.reduce((sum, venta) => sum + Number(venta.total), 0);

  async function abrirJornadaSilenciosa() {
    const data = await api.post('/jornadas/abrir', { fecha });
    setJornada(data);
    return data;
  }

  async function cargarTodo() {
    try {
      setMensaje('');
      setError('');
      const jornadaActual = await abrirJornadaSilenciosa();
      const [clientesData, inventarioData, ventasData] = await Promise.all([
        api.get(`/clientes?dia=${encodeURIComponent(dia)}`),
        api.get(`/jornadas/${jornadaActual.id_jornada}/productos`),
        api.get(`/ventas?fecha=${fecha}`)
      ]);
      setClientes(clientesData);
      setInventario(inventarioData);
      setVentas(ventasData);
      setItems([]);
      setIdCliente('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    cargarTodo();
  }, [fecha, dia]);

  function cantidadSeleccionada(idProducto) {
    const item = items.find((producto) => Number(producto.id_producto) === Number(idProducto));
    return item ? item.cantidad : 0;
  }

  function actualizarCantidad(producto, nuevaCantidad) {
    setError('');
    const cantidad = Math.max(0, Math.floor(Number(nuevaCantidad) || 0));

    if (cantidad > Number(producto.cantidad_disponible)) {
      setError(`Solo quedan ${producto.cantidad_disponible} de ${producto.nombre}.`);
      return;
    }

    if (cantidad === 0) {
      setItems(items.filter((item) => Number(item.id_producto) !== Number(producto.id_producto)));
      return;
    }

    const nuevoItem = {
      id_producto: producto.id_producto,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      cantidad
    };

    const existe = items.some((item) => Number(item.id_producto) === Number(producto.id_producto));
    if (existe) {
      setItems(items.map((item) => Number(item.id_producto) === Number(producto.id_producto) ? nuevoItem : item));
    } else {
      setItems([...items, nuevoItem]);
    }
  }

  async function registrarVenta(e) {
    e.preventDefault();
    if (!jornada) return setError('Primero debes abrir una jornada.');
    if (!idCliente) return setError('Selecciona un cliente.');
    if (items.length === 0) return setError('Toca al menos un pan para agregarlo a la venta.');

    try {
      setError('');
      setMensaje('');
      await api.post('/ventas', {
        id_jornada: jornada.id_jornada,
        id_cliente: Number(idCliente),
        items: items.map((item) => ({ id_producto: item.id_producto, cantidad: item.cantidad }))
      });
      setMensaje('Venta registrada correctamente. El inventario ya se descontó.');
      setItems([]);
      setIdCliente('');
      await cargarTodo();
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminarVenta(idVenta) {
    if (!confirm('¿Seguro que deseas eliminar esta venta? El stock se va a restaurar.')) return;
    try {
      setError('');
      setMensaje('');
      await api.delete(`/ventas/${idVenta}`);
      setMensaje('Venta eliminada correctamente. El stock fue restaurado.');
      await cargarTodo();
    } catch (err) {
      setError(err.message);
    }
  }

  function exportarPDF() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Reporte de ventas - Panadería', 14, 18);
    doc.setFontSize(10);
    doc.text(`Fecha: ${fecha}`, 14, 26);
    doc.text(`Día: ${dia}`, 14, 32);
    doc.text(`Total vendido: ${money(totalVendidoDia)}`, 14, 38);

    autoTable(doc, {
      startY: 46,
      head: [['Cliente', 'Productos', 'Total', 'Hora']],
      body: ventas.map((venta) => [
        venta.cliente,
        venta.detalles.map((detalle) => `${detalle.cantidad} x ${detalle.producto}`).join('\n'),
        money(venta.total),
        new Date(venta.fecha_hora).toLocaleTimeString()
      ]),
      styles: { cellPadding: 3, fontSize: 9 },
      headStyles: { fillColor: [33, 37, 41] }
    });

    doc.save(`ventas-panaderia-${fecha}.pdf`);
  }

  return (
    <div className="fade-in">
      {mensaje && <div className="alert alert-success big-alert">{mensaje}</div>}
      {error && <div className="alert alert-danger big-alert">{error}</div>}

      <div className="card-panel mb-3">
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label big-label">Fecha de venta</label>
            <input className="form-control big-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="col-md-3">
            <button className="btn btn-outline-primary btn-lg w-100" onClick={cargarTodo} type="button">Actualizar</button>
          </div>
          <div className="col-md-5">
            <div className="mini-status big-status">Día: <strong>{dia}</strong> · Total vendido: <strong>{money(totalVendidoDia)}</strong></div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-7">
          <form className="card-panel" onSubmit={registrarVenta}>
            <div className="step-title">
              <span>1</span>
              <div>
                <h5>Selecciona el cliente</h5>
                <p>Solo aparecen los clientes programados para {dia}.</p>
              </div>
            </div>

            {clientes.length === 0 && (
              <div className="empty-state mb-3">
                <strong>No hay clientes para {dia}.</strong>
                <p>Agrega clientes o revisa sus días de visita.</p>
                <button className="btn btn-outline-primary btn-lg" type="button" onClick={() => onNavigate('clientes')}>Ir a clientes</button>
              </div>
            )}

            <div className="client-grid mb-4">
              {clientes.map((cliente) => (
                <button
                  type="button"
                  key={cliente.id_cliente}
                  className={`client-button ${Number(idCliente) === Number(cliente.id_cliente) ? 'active' : ''}`}
                  onClick={() => setIdCliente(cliente.id_cliente)}
                >
                  <strong>{cliente.nombre}</strong>
                  <small>{cliente.direccion || 'Sin dirección'}</small>
                </button>
              ))}
            </div>

            <div className="step-title">
              <span>2</span>
              <div>
                <h5>Toca los panes vendidos</h5>
                <p>Usa +1, +5 o escribe la cantidad.</p>
              </div>
            </div>

            {inventario.length === 0 && (
              <div className="empty-state mb-3">
                <strong>No hay pan cargado para vender.</strong>
                <p>Primero carga las cantidades del día.</p>
                <button className="btn btn-outline-primary btn-lg" type="button" onClick={() => onNavigate('jornada')}>Ir a cargar pan</button>
              </div>
            )}

            <div className="sale-product-grid">
              {inventario.map((producto) => {
                const seleccionada = cantidadSeleccionada(producto.id_producto);
                return (
                  <div className={`sale-product-card ${seleccionada > 0 ? 'selected' : ''}`} key={producto.id_producto}>
                    <div className="sale-product-head">
                      <div>
                        <strong>{producto.nombre}</strong>
                        <small>{money(producto.precio)} · quedan {producto.cantidad_disponible}</small>
                      </div>
                      <span>{seleccionada}</span>
                    </div>

                    <div className="qty-controls">
                      <button type="button" onClick={() => actualizarCantidad(producto, seleccionada - 1)}>-</button>
                      <input
                        type="number"
                        min="0"
                        max={producto.cantidad_disponible}
                        value={seleccionada}
                        onChange={(e) => actualizarCantidad(producto, e.target.value)}
                      />
                      <button type="button" onClick={() => actualizarCantidad(producto, seleccionada + 1)}>+1</button>
                      <button type="button" onClick={() => actualizarCantidad(producto, seleccionada + 5)}>+5</button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sale-summary mt-4">
              <div>
                <span>Cliente</span>
                <strong>{clienteSeleccionado ? clienteSeleccionado.nombre : 'Sin seleccionar'}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{money(totalVenta)}</strong>
              </div>
            </div>

            <div className="d-flex gap-2 mt-3 flex-wrap">
              <button className="btn btn-primary btn-xl flex-fill" type="submit">Registrar venta</button>
              <button className="btn btn-outline-secondary btn-xl" type="button" onClick={() => setItems([])}>Limpiar</button>
            </div>
          </form>
        </div>

        <div className="col-xl-5">
          <div className="card-panel mb-3">
            <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
              <div>
                <h5 className="mb-1">Ventas del día</h5>
                <p className="text-muted mb-0">Aquí queda todo lo vendido hoy.</p>
              </div>
              <button className="btn btn-outline-danger btn-lg" onClick={exportarPDF} disabled={ventas.length === 0} type="button">Exportar PDF</button>
            </div>

            <div className="sales-list">
              {ventas.map((venta) => (
                <div className="sale-row" key={venta.id_venta}>
                  <div>
                    <strong>{venta.cliente}</strong>
                    <small>{venta.detalles.map((detalle) => `${detalle.cantidad} ${detalle.producto}`).join(' · ')}</small>
                  </div>
                  <div className="text-end">
                    <strong>{money(venta.total)}</strong>
                    <small>{new Date(venta.fecha_hora).toLocaleTimeString()}</small>
                    <button className="btn btn-sm btn-outline-danger mt-1" onClick={() => eliminarVenta(venta.id_venta)} type="button">Eliminar</button>
                  </div>
                </div>
              ))}
              {ventas.length === 0 && <p className="text-muted text-center mb-0">No hay ventas registradas para este día.</p>}
            </div>
          </div>

          <div className="card-panel">
            <h5>Stock disponible</h5>
            <div className="stock-list">
              {inventario.map((producto) => (
                <div className="stock-pill" key={producto.id_producto}>
                  <span>{producto.nombre}</span>
                  <strong>{producto.cantidad_disponible}</strong>
                </div>
              ))}
              {inventario.length === 0 && <p className="text-muted mb-0">Carga productos en “Cargar pan del día” para poder vender.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Ventas;
