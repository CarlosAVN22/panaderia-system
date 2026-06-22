const { sql, poolPromise } = require('../config/db');

const DIAS_VALIDOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function limpiarDias(dias = []) {
  return [...new Set(dias)].filter((dia) => DIAS_VALIDOS.includes(dia));
}

async function listarClientes(req, res, next) {
  try {
    const { dia } = req.query;
    const pool = await poolPromise;

    let clientesQuery = `
      SELECT DISTINCT c.id_cliente, c.nombre, c.telefono, c.direccion, c.referencia, c.estado
      FROM dbo.clientes c
    `;

    const request = pool.request();

    if (dia) {
      clientesQuery += `
        INNER JOIN dbo.cliente_dias_visita cd ON cd.id_cliente = c.id_cliente
        WHERE c.estado = 1 AND cd.dia_semana = @dia
      `;
      request.input('dia', sql.NVarChar(20), dia);
    } else {
      clientesQuery += ` WHERE c.estado = 1 `;
    }

    clientesQuery += ` ORDER BY c.nombre ASC `;

    const clientesResult = await request.query(clientesQuery);
    const ids = clientesResult.recordset.map((c) => c.id_cliente);

    if (ids.length === 0) return res.json([]);

    const diasResult = await pool.request().query(`
      SELECT id_cliente, dia_semana
      FROM dbo.cliente_dias_visita
      WHERE id_cliente IN (${ids.join(',')})
      ORDER BY id_cliente
    `);

    const diasMap = {};
    diasResult.recordset.forEach((row) => {
      if (!diasMap[row.id_cliente]) diasMap[row.id_cliente] = [];
      diasMap[row.id_cliente].push(row.dia_semana);
    });

    const clientes = clientesResult.recordset.map((cliente) => ({
      ...cliente,
      dias_visita: diasMap[cliente.id_cliente] || []
    }));

    res.json(clientes);
  } catch (error) {
    next(error);
  }
}

async function crearCliente(req, res, next) {
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    const { nombre, telefono, direccion, referencia, dias_visita } = req.body;
    if (!nombre) return res.status(400).json({ message: 'El nombre del cliente es obligatorio.' });

    const dias = limpiarDias(dias_visita);
    await transaction.begin();

    const request = new sql.Request(transaction);
    const clienteResult = await request
      .input('nombre', sql.NVarChar(150), nombre.trim())
      .input('telefono', sql.NVarChar(30), telefono || null)
      .input('direccion', sql.NVarChar(sql.MAX), direccion || null)
      .input('referencia', sql.NVarChar(sql.MAX), referencia || null)
      .query(`
        INSERT INTO dbo.clientes (nombre, telefono, direccion, referencia)
        OUTPUT INSERTED.id_cliente, INSERTED.nombre, INSERTED.telefono, INSERTED.direccion, INSERTED.referencia, INSERTED.estado
        VALUES (@nombre, @telefono, @direccion, @referencia)
      `);

    const cliente = clienteResult.recordset[0];

    for (const dia of dias) {
      await new sql.Request(transaction)
        .input('id_cliente', sql.Int, cliente.id_cliente)
        .input('dia', sql.NVarChar(20), dia)
        .query(`
          INSERT INTO dbo.cliente_dias_visita (id_cliente, dia_semana)
          VALUES (@id_cliente, @dia)
        `);
    }

    await transaction.commit();
    res.status(201).json({ ...cliente, dias_visita: dias });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
}

async function actualizarCliente(req, res, next) {
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);

  try {
    const { id } = req.params;
    const { nombre, telefono, direccion, referencia, dias_visita } = req.body;
    if (!nombre) return res.status(400).json({ message: 'El nombre del cliente es obligatorio.' });

    const dias = limpiarDias(dias_visita);
    await transaction.begin();

    const clienteResult = await new sql.Request(transaction)
      .input('id', sql.Int, Number(id))
      .input('nombre', sql.NVarChar(150), nombre.trim())
      .input('telefono', sql.NVarChar(30), telefono || null)
      .input('direccion', sql.NVarChar(sql.MAX), direccion || null)
      .input('referencia', sql.NVarChar(sql.MAX), referencia || null)
      .query(`
        UPDATE dbo.clientes
        SET nombre = @nombre, telefono = @telefono, direccion = @direccion, referencia = @referencia
        OUTPUT INSERTED.id_cliente, INSERTED.nombre, INSERTED.telefono, INSERTED.direccion, INSERTED.referencia, INSERTED.estado
        WHERE id_cliente = @id AND estado = 1
      `);

    if (!clienteResult.recordset[0]) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Cliente no encontrado.' });
    }

    await new sql.Request(transaction)
      .input('id', sql.Int, Number(id))
      .query(`DELETE FROM dbo.cliente_dias_visita WHERE id_cliente = @id`);

    for (const dia of dias) {
      await new sql.Request(transaction)
        .input('id_cliente', sql.Int, Number(id))
        .input('dia', sql.NVarChar(20), dia)
        .query(`
          INSERT INTO dbo.cliente_dias_visita (id_cliente, dia_semana)
          VALUES (@id_cliente, @dia)
        `);
    }

    await transaction.commit();
    res.json({ ...clienteResult.recordset[0], dias_visita: dias });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
}

async function eliminarCliente(req, res, next) {
  try {
    const { id } = req.params;
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, Number(id))
      .query(`UPDATE dbo.clientes SET estado = 0 WHERE id_cliente = @id AND estado = 1`);

    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Cliente no encontrado.' });
    res.json({ message: 'Cliente eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarClientes,
  crearCliente,
  actualizarCliente,
  eliminarCliente
};
