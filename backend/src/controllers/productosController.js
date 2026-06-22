const { sql, poolPromise } = require('../config/db');

async function listarProductos(req, res, next) {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT id_producto, nombre, precio, categoria, estado
      FROM dbo.productos
      WHERE estado = 1
      ORDER BY nombre ASC
    `);
    res.json(result.recordset);
  } catch (error) {
    next(error);
  }
}

async function crearProducto(req, res, next) {
  try {
    const { nombre, precio, categoria } = req.body;
    if (!nombre || Number(precio) < 0 || precio === undefined) {
      return res.status(400).json({ message: 'Nombre y precio válido son obligatorios.' });
    }

    const pool = await poolPromise;
    const result = await pool.request()
      .input('nombre', sql.NVarChar(100), nombre.trim())
      .input('precio', sql.Decimal(10, 2), Number(precio))
      .input('categoria', sql.NVarChar(100), categoria || null)
      .query(`
        INSERT INTO dbo.productos (nombre, precio, categoria)
        OUTPUT INSERTED.id_producto, INSERTED.nombre, INSERTED.precio, INSERTED.categoria, INSERTED.estado
        VALUES (@nombre, @precio, @categoria)
      `);

    res.status(201).json(result.recordset[0]);
  } catch (error) {
    next(error);
  }
}

async function actualizarProducto(req, res, next) {
  try {
    const { id } = req.params;
    const { nombre, precio, categoria } = req.body;
    if (!nombre || Number(precio) < 0 || precio === undefined) {
      return res.status(400).json({ message: 'Nombre y precio válido son obligatorios.' });
    }

    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, Number(id))
      .input('nombre', sql.NVarChar(100), nombre.trim())
      .input('precio', sql.Decimal(10, 2), Number(precio))
      .input('categoria', sql.NVarChar(100), categoria || null)
      .query(`
        UPDATE dbo.productos
        SET nombre = @nombre, precio = @precio, categoria = @categoria
        OUTPUT INSERTED.id_producto, INSERTED.nombre, INSERTED.precio, INSERTED.categoria, INSERTED.estado
        WHERE id_producto = @id AND estado = 1
      `);

    if (!result.recordset[0]) return res.status(404).json({ message: 'Producto no encontrado.' });
    res.json(result.recordset[0]);
  } catch (error) {
    next(error);
  }
}

async function eliminarProducto(req, res, next) {
  try {
    const { id } = req.params;
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, Number(id))
      .query(`
        UPDATE dbo.productos
        SET estado = 0
        WHERE id_producto = @id AND estado = 1
      `);

    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Producto no encontrado.' });
    res.json({ message: 'Producto eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto
};
