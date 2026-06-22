const { sql, poolPromise } = require('../config/db');
const { fechaActualISO } = require('../utils/fecha');


async function abrirJornada(req, res, next) {
  try {
    const fecha = req.body.fecha || req.query.fecha || fechaActualISO();
    const pool = await poolPromise;

    await pool.request()
      .input('fecha', sql.Date, fecha)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM dbo.jornadas WHERE fecha = @fecha)
        BEGIN
          INSERT INTO dbo.jornadas (fecha, estado) VALUES (@fecha, 'Abierta')
        END
      `);

    const result = await pool.request()
      .input('fecha', sql.Date, fecha)
      .query(`SELECT id_jornada, fecha, estado FROM dbo.jornadas WHERE fecha = @fecha`);

    res.json(result.recordset[0]);
  } catch (error) {
    next(error);
  }
}

async function obtenerJornadaPorFecha(req, res, next) {
  try {
    const fecha = req.query.fecha || fechaActualISO();
    const pool = await poolPromise;
    const result = await pool.request()
      .input('fecha', sql.Date, fecha)
      .query(`SELECT id_jornada, fecha, estado FROM dbo.jornadas WHERE fecha = @fecha`);

    if (!result.recordset[0]) return res.status(404).json({ message: 'No existe jornada para esa fecha.' });
    res.json(result.recordset[0]);
  } catch (error) {
    next(error);
  }
}

async function listarProductosJornada(req, res, next) {
  try {
    const { id } = req.params;
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id_jornada', sql.Int, Number(id))
      .query(`
        SELECT
          jp.id_jornada_producto,
          jp.id_jornada,
          p.id_producto,
          p.nombre,
          p.precio,
          p.categoria,
          jp.cantidad_inicial,
          jp.cantidad_disponible,
          (jp.cantidad_inicial - jp.cantidad_disponible) AS cantidad_vendida
        FROM dbo.jornada_productos jp
        INNER JOIN dbo.productos p ON p.id_producto = jp.id_producto
        WHERE jp.id_jornada = @id_jornada AND p.estado = 1
        ORDER BY p.nombre ASC
      `);

    res.json(result.recordset);
  } catch (error) {
    next(error);
  }
}

async function guardarProductoJornada(req, res, next) {
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    const { id } = req.params;
    const { id_producto, cantidad_inicial } = req.body;
    const cantidadInicial = Number(cantidad_inicial);

    if (!id_producto || Number.isNaN(cantidadInicial) || cantidadInicial < 0) {
      return res.status(400).json({ message: 'Producto y cantidad inicial válida son obligatorios.' });
    }

    await transaction.begin();

    const vendidoResult = await new sql.Request(transaction)
      .input('id_jornada', sql.Int, Number(id))
      .input('id_producto', sql.Int, Number(id_producto))
      .query(`
        SELECT ISNULL(SUM(vd.cantidad), 0) AS vendido
        FROM dbo.venta_detalle vd
        INNER JOIN dbo.ventas v ON v.id_venta = vd.id_venta
        WHERE v.id_jornada = @id_jornada AND vd.id_producto = @id_producto
      `);

    const vendido = Number(vendidoResult.recordset[0].vendido || 0);
    if (cantidadInicial < vendido) {
      await transaction.rollback();
      return res.status(400).json({
        message: `No puedes poner ${cantidadInicial} porque ya se vendieron ${vendido} unidades de este producto.`
      });
    }

    const disponible = cantidadInicial - vendido;

    await new sql.Request(transaction)
      .input('id_jornada', sql.Int, Number(id))
      .input('id_producto', sql.Int, Number(id_producto))
      .input('cantidad_inicial', sql.Int, cantidadInicial)
      .input('cantidad_disponible', sql.Int, disponible)
      .query(`
        IF EXISTS (SELECT 1 FROM dbo.jornada_productos WHERE id_jornada = @id_jornada AND id_producto = @id_producto)
        BEGIN
          UPDATE dbo.jornada_productos
          SET cantidad_inicial = @cantidad_inicial,
              cantidad_disponible = @cantidad_disponible
          WHERE id_jornada = @id_jornada AND id_producto = @id_producto
        END
        ELSE
        BEGIN
          INSERT INTO dbo.jornada_productos (id_jornada, id_producto, cantidad_inicial, cantidad_disponible)
          VALUES (@id_jornada, @id_producto, @cantidad_inicial, @cantidad_disponible)
        END
      `);

    await transaction.commit();
    res.json({ message: 'Producto de jornada guardado correctamente.' });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
}

module.exports = {
  abrirJornada,
  obtenerJornadaPorFecha,
  listarProductosJornada,
  guardarProductoJornada
};
