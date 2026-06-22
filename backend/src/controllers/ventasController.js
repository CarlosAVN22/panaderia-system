const { sql, poolPromise } = require('../config/db');
const { fechaActualISO } = require('../utils/fecha');

async function listarVentas(req, res, next) {
  try {
    const fecha = req.query.fecha || fechaActualISO();
    const pool = await poolPromise;

    const ventasResult = await pool.request()
      .input('fecha', sql.Date, fecha)
      .query(`
        SELECT
          v.id_venta,
          v.id_jornada,
          v.id_cliente,
          c.nombre AS cliente,
          v.total,
          v.fecha_hora
        FROM dbo.ventas v
        INNER JOIN dbo.jornadas j ON j.id_jornada = v.id_jornada
        INNER JOIN dbo.clientes c ON c.id_cliente = v.id_cliente
        WHERE j.fecha = @fecha
        ORDER BY v.fecha_hora DESC
      `);

    const ids = ventasResult.recordset.map((v) => v.id_venta);
    if (ids.length === 0) return res.json([]);

    const detallesResult = await pool.request().query(`
      SELECT
        vd.id_venta,
        vd.id_producto,
        p.nombre AS producto,
        vd.cantidad,
        vd.precio_unitario,
        vd.subtotal
      FROM dbo.venta_detalle vd
      INNER JOIN dbo.productos p ON p.id_producto = vd.id_producto
      WHERE vd.id_venta IN (${ids.join(',')})
      ORDER BY vd.id_venta DESC, p.nombre ASC
    `);

    const detalleMap = {};
    detallesResult.recordset.forEach((detalle) => {
      if (!detalleMap[detalle.id_venta]) detalleMap[detalle.id_venta] = [];
      detalleMap[detalle.id_venta].push(detalle);
    });

    const ventas = ventasResult.recordset.map((venta) => ({
      ...venta,
      detalles: detalleMap[venta.id_venta] || []
    }));

    res.json(ventas);
  } catch (error) {
    next(error);
  }
}

async function crearVenta(req, res, next) {
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    const { id_jornada, id_cliente, items } = req.body;
    if (!id_jornada || !id_cliente || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Jornada, cliente y productos son obligatorios.' });
    }

    await transaction.begin();

    const ventaResult = await new sql.Request(transaction)
      .input('id_jornada', sql.Int, Number(id_jornada))
      .input('id_cliente', sql.Int, Number(id_cliente))
      .query(`
        INSERT INTO dbo.ventas (id_jornada, id_cliente, total)
        OUTPUT INSERTED.id_venta
        VALUES (@id_jornada, @id_cliente, 0)
      `);

    const idVenta = ventaResult.recordset[0].id_venta;
    let total = 0;

    for (const item of items) {
      const idProducto = Number(item.id_producto);
      const cantidad = Number(item.cantidad);

      if (!idProducto || Number.isNaN(cantidad) || cantidad <= 0) {
        throw new Error('Todas las cantidades deben ser mayores a cero.');
      }

      const inventarioResult = await new sql.Request(transaction)
        .input('id_jornada', sql.Int, Number(id_jornada))
        .input('id_producto', sql.Int, idProducto)
        .query(`
          SELECT TOP 1
            jp.id_jornada_producto,
            jp.cantidad_disponible,
            p.nombre,
            p.precio
          FROM dbo.jornada_productos jp WITH (UPDLOCK, ROWLOCK)
          INNER JOIN dbo.productos p ON p.id_producto = jp.id_producto
          WHERE jp.id_jornada = @id_jornada
            AND jp.id_producto = @id_producto
            AND p.estado = 1
        `);

      const inventario = inventarioResult.recordset[0];
      if (!inventario) {
        throw new Error('Uno de los productos no está cargado en la jornada del día.');
      }

      if (inventario.cantidad_disponible < cantidad) {
        throw new Error(`No hay suficiente stock de ${inventario.nombre}. Disponible: ${inventario.cantidad_disponible}.`);
      }

      const precio = Number(inventario.precio);
      const subtotal = Number((precio * cantidad).toFixed(2));
      total += subtotal;

      await new sql.Request(transaction)
        .input('id_venta', sql.Int, idVenta)
        .input('id_producto', sql.Int, idProducto)
        .input('cantidad', sql.Int, cantidad)
        .input('precio_unitario', sql.Decimal(10, 2), precio)
        .input('subtotal', sql.Decimal(10, 2), subtotal)
        .query(`
          INSERT INTO dbo.venta_detalle (id_venta, id_producto, cantidad, precio_unitario, subtotal)
          VALUES (@id_venta, @id_producto, @cantidad, @precio_unitario, @subtotal)
        `);

      await new sql.Request(transaction)
        .input('id_jornada_producto', sql.Int, inventario.id_jornada_producto)
        .input('cantidad', sql.Int, cantidad)
        .query(`
          UPDATE dbo.jornada_productos
          SET cantidad_disponible = cantidad_disponible - @cantidad
          WHERE id_jornada_producto = @id_jornada_producto
        `);
    }

    await new sql.Request(transaction)
      .input('id_venta', sql.Int, idVenta)
      .input('total', sql.Decimal(10, 2), total)
      .query(`UPDATE dbo.ventas SET total = @total WHERE id_venta = @id_venta`);

    await transaction.commit();
    res.status(201).json({ message: 'Venta registrada correctamente.', id_venta: idVenta, total });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
}

async function eliminarVenta(req, res, next) {
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    const { id } = req.params;
    await transaction.begin();

    const detalles = await new sql.Request(transaction)
      .input('id_venta', sql.Int, Number(id))
      .query(`
        SELECT v.id_jornada, vd.id_producto, vd.cantidad
        FROM dbo.venta_detalle vd
        INNER JOIN dbo.ventas v ON v.id_venta = vd.id_venta
        WHERE vd.id_venta = @id_venta
      `);

    if (detalles.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Venta no encontrada.' });
    }

    for (const detalle of detalles.recordset) {
      await new sql.Request(transaction)
        .input('id_jornada', sql.Int, detalle.id_jornada)
        .input('id_producto', sql.Int, detalle.id_producto)
        .input('cantidad', sql.Int, detalle.cantidad)
        .query(`
          UPDATE dbo.jornada_productos
          SET cantidad_disponible = cantidad_disponible + @cantidad
          WHERE id_jornada = @id_jornada AND id_producto = @id_producto
        `);
    }

    await new sql.Request(transaction)
      .input('id_venta', sql.Int, Number(id))
      .query(`DELETE FROM dbo.ventas WHERE id_venta = @id_venta`);

    await transaction.commit();
    res.json({ message: 'Venta eliminada y stock restaurado correctamente.' });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
}

module.exports = {
  listarVentas,
  crearVenta,
  eliminarVenta
};
