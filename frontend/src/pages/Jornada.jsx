import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { hoyISO } from '../utils/fecha.js';


function Jornada({ onNavigate }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [jornada, setJornada] = useState(null);
  const [productos, setProductos] = useState([]);
  const [inventario, setInventario] = useState([]);
  const [cantidades, setCantidades] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const totalCargado = useMemo(() => {
    return Object.values(cantidades).reduce((sum, value) => sum + Number(value || 0), 0);
  }, [cantidades]);

  const totalDisponible = useMemo(() => {
    return inventario.reduce((sum, item) => sum + Number(item.cantidad_disponible || 0), 0);
  }, [inventario]);

  async function cargarPantalla(fechaSeleccionada = fecha) {
    try {
      setMensaje('');
      setError('');
      const [productosData, jornadaData] = await Promise.all([
        api.get('/productos'),
        api.post('/jornadas/abrir', { fecha: fechaSeleccionada })
      ]);

      setProductos(productosData);
      setJornada(jornadaData);

      const inventarioData = await api.get(`/jornadas/${jornadaData.id_jornada}/productos`);
      setInventario(inventarioData);

      const nuevoMapa = {};
      productosData.forEach((producto) => {
        nuevoMapa[producto.id_producto] = '';
      });
      inventarioData.forEach((item) => {
        nuevoMapa[item.id_producto] = item.cantidad_inicial;
      });
      setCantidades(nuevoMapa);
    } catch (err) {
      setError(err.message);
    }
  }

  function cambiarCantidad(idProducto, value) {
    const numero = Number(value);
    setCantidades({
      ...cantidades,
      [idProducto]: value === '' ? '' : Math.max(0, Number.isNaN(numero) ? 0 : Math.floor(numero))
    });
  }

  function cantidadActual(idProducto) {
    return cantidades[idProducto] ?? '';
  }

  async function guardarTodasLasCantidades(e) {
    e.preventDefault();
    if (!jornada) return setError('No hay jornada abierta para esta fecha.');

    try {
      setGuardando(true);
      setMensaje('');
      setError('');

      const productosAGuardar = productos.filter((producto) => {
        const cantidad = Number(cantidadActual(producto.id_producto) || 0);
        const yaExiste = inventario.some((item) => Number(item.id_producto) === Number(producto.id_producto));
        return cantidad > 0 || yaExiste;
      });

      if (productosAGuardar.length === 0) {
        setError('Escribe al menos una cantidad para cargar pan.');
        return;
      }

      for (const producto of productosAGuardar) {
        await api.post(`/jornadas/${jornada.id_jornada}/productos`, {
          id_producto: producto.id_producto,
          cantidad_inicial: Number(cantidadActual(producto.id_producto) || 0)
        });
      }

      setMensaje('Cantidades del día guardadas correctamente. Ya puedes vender.');
      await cargarPantalla();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  useEffect(() => {
    cargarPantalla();
  }, []);

  return (
    <div className="fade-in">
      {mensaje && <div className="alert alert-success big-alert">{mensaje}</div>}
      {error && <div className="alert alert-warning big-alert">{error}</div>}

      <div className="card-panel mb-3">
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label big-label">Fecha</label>
            <input className="form-control big-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="col-md-4">
            <button className="btn btn-primary btn-lg w-100" onClick={() => cargarPantalla(fecha)} type="button">
              Abrir día
            </button>
          </div>
          <div className="col-md-4">
            <div className="mini-status big-status">
              Jornada: <strong>{jornada ? jornada.estado : 'Cargando...'}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <div className="stat-card compact-stat">
            <span>Pan escrito para salir</span>
            <strong>{totalCargado}</strong>
          </div>
        </div>
        <div className="col-md-6">
          <div className="stat-card compact-stat">
            <span>Pan disponible ahora</span>
            <strong>{totalDisponible}</strong>
          </div>
        </div>
      </div>

      <form onSubmit={guardarTodasLasCantidades}>
        <div className="card-panel">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h5 className="mb-1">Cantidades de pan para hoy</h5>
              <p className="text-muted mb-0">Escribe las cantidades y presiona un solo botón para guardar todo.</p>
            </div>
            <button className="btn btn-primary btn-lg" type="submit" disabled={guardando || productos.length === 0}>
              {guardando ? 'Guardando...' : 'Guardar todo'}
            </button>
          </div>

          {productos.length === 0 && (
            <div className="empty-state">
              <strong>No hay productos registrados.</strong>
              <p>Primero entra a Productos y agrega los tipos de pan.</p>
              <button className="btn btn-outline-primary btn-lg" type="button" onClick={() => onNavigate('productos')}>Ir a productos</button>
            </div>
          )}

          <div className="load-grid">
            {productos.map((producto) => {
              const itemInventario = inventario.find((item) => Number(item.id_producto) === Number(producto.id_producto));
              return (
                <div className="load-card" key={producto.id_producto}>
                  <div>
                    <strong>{producto.nombre}</strong>
                    <small>{producto.categoria || 'Producto'} · ${Number(producto.precio).toFixed(2)}</small>
                    {itemInventario && (
                      <span className="available-line">Disponible: {itemInventario.cantidad_disponible}</span>
                    )}
                  </div>
                  <input
                    className="form-control quantity-input"
                    type="number"
                    min="0"
                    value={cantidadActual(producto.id_producto)}
                    onChange={(e) => cambiarCantidad(producto.id_producto, e.target.value)}
                    placeholder="0"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </form>

      <div className="card-panel mt-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h5 className="mb-1">Siguiente paso</h5>
            <p className="text-muted mb-0">Cuando ya guardaste la carga del día, puedes registrar ventas.</p>
          </div>
          <button className="btn btn-success btn-lg" type="button" onClick={() => onNavigate('ventas')}>Ir a vender</button>
        </div>
      </div>
    </div>
  );
}

export default Jornada;
