const { sql, poolPromise } = require('../config/db');
const { fechaActualISO } = require('../utils/fecha');

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function diaDeFecha(fecha) {
  const date = new Date(`${fecha}T00:00:00`);
  return DIAS[date.getDay()];
}

async function obtenerDashboard(req, res, next) {
  try {
    const fecha = req.query.fecha || fechaActualISO();
    const dia = diaDeFecha(fecha);
    const pool = await poolPromise;

    const jornadaResult = await pool.request()
      .input('fecha', sql.Date, fecha)
      .query(`SELECT id_jornada, fecha, estado FROM dbo.jornadas WHERE fecha = @fecha`);

    const jornada = jornadaResult.recordset[0] || null;

    const clientesResult = await pool.request()
      .input('dia', sql.NVarChar(20), dia)
      .query(`
        SELECT COUNT(DISTINCT c.id_cliente) AS clientes_hoy
        FROM dbo.clientes c
        INNER JOIN dbo.cliente_dias_visita cd ON cd.id_cliente = c.id_cliente
        WHERE c.estado = 1 AND cd.dia_semana = @dia
      `);

    let resumen = {
      fecha,
      dia,
      jornada,
      clientes_hoy: clientesResult.recordset[0].clientes_hoy || 0,
      total_vendido: 0,
      cantidad_ventas: 0,
      productos_cargados: 0,
      productos_restantes: 0,
      ventas_recientes: []
    };

    if (!jornada) return res.json(resumen);

    const metricsResult = await pool.request()
      .input('id_jornada', sql.Int, jornada.id_jornada)
      .query(`
        SELECT
          ISNULL((SELECT SUM(total) FROM dbo.ventas WHERE id_jornada = @id_jornada), 0) AS total_vendido,
          ISNULL((SELECT COUNT(*) FROM dbo.ventas WHERE id_jornada = @id_jornada), 0) AS cantidad_ventas,
          ISNULL((SELECT SUM(cantidad_inicial) FROM dbo.jornada_productos WHERE id_jornada = @id_jornada), 0) AS productos_cargados,
          ISNULL((SELECT SUM(cantidad_disponible) FROM dbo.jornada_productos WHERE id_jornada = @id_jornada), 0) AS productos_restantes
      `);

    const recientesResult = await pool.request()
      .input('id_jornada', sql.Int, jornada.id_jornada)
      .query(`
        SELECT TOP 5 v.id_venta, c.nombre AS cliente, v.total, v.fecha_hora
        FROM dbo.ventas v
        INNER JOIN dbo.clientes c ON c.id_cliente = v.id_cliente
        WHERE v.id_jornada = @id_jornada
        ORDER BY v.fecha_hora DESC
      `);

    resumen = {
      ...resumen,
      ...metricsResult.recordset[0],
      ventas_recientes: recientesResult.recordset
    };

    res.json(resumen);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  obtenerDashboard
};
