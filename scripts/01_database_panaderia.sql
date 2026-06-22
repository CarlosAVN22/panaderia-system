/*
    Sistema Panadería - SQL Server / SSMS
    Ejecutar este script completo en SSMS conectado a tu servidor:
    LAPTOPCARLOS\SQLEXPRESS
*/

IF DB_ID(N'PanaderiaDB') IS NULL
BEGIN
    CREATE DATABASE PanaderiaDB;
END
GO

USE PanaderiaDB;
GO

IF OBJECT_ID(N'dbo.venta_detalle', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.venta_detalle (
        id_venta_detalle INT IDENTITY(1,1) PRIMARY KEY,
        id_venta INT NOT NULL,
        id_producto INT NOT NULL,
        cantidad INT NOT NULL,
        precio_unitario DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(10,2) NOT NULL,
        CONSTRAINT CK_venta_detalle_cantidad CHECK (cantidad > 0),
        CONSTRAINT CK_venta_detalle_precio CHECK (precio_unitario >= 0),
        CONSTRAINT CK_venta_detalle_subtotal CHECK (subtotal >= 0)
    );
END
GO

IF OBJECT_ID(N'dbo.ventas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ventas (
        id_venta INT IDENTITY(1,1) PRIMARY KEY,
        id_jornada INT NOT NULL,
        id_cliente INT NOT NULL,
        total DECIMAL(10,2) NOT NULL DEFAULT 0,
        fecha_hora DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT CK_ventas_total CHECK (total >= 0)
    );
END
GO

IF OBJECT_ID(N'dbo.jornada_productos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.jornada_productos (
        id_jornada_producto INT IDENTITY(1,1) PRIMARY KEY,
        id_jornada INT NOT NULL,
        id_producto INT NOT NULL,
        cantidad_inicial INT NOT NULL,
        cantidad_disponible INT NOT NULL,
        CONSTRAINT CK_jp_inicial CHECK (cantidad_inicial >= 0),
        CONSTRAINT CK_jp_disponible CHECK (cantidad_disponible >= 0),
        CONSTRAINT UQ_jornada_producto UNIQUE (id_jornada, id_producto)
    );
END
GO

IF OBJECT_ID(N'dbo.jornadas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.jornadas (
        id_jornada INT IDENTITY(1,1) PRIMARY KEY,
        fecha DATE NOT NULL,
        estado VARCHAR(20) NOT NULL DEFAULT 'Abierta',
        creado_en DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT UQ_jornadas_fecha UNIQUE (fecha),
        CONSTRAINT CK_jornadas_estado CHECK (estado IN ('Abierta', 'Cerrada'))
    );
END
GO

IF OBJECT_ID(N'dbo.cliente_dias_visita', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.cliente_dias_visita (
        id_cliente_dia INT IDENTITY(1,1) PRIMARY KEY,
        id_cliente INT NOT NULL,
        dia_semana NVARCHAR(20) NOT NULL,
        CONSTRAINT CK_cliente_dia CHECK (dia_semana IN (N'Lunes', N'Martes', N'Miércoles', N'Jueves', N'Viernes', N'Sábado')),
        CONSTRAINT UQ_cliente_dia UNIQUE (id_cliente, dia_semana)
    );
END
GO

IF OBJECT_ID(N'dbo.clientes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.clientes (
        id_cliente INT IDENTITY(1,1) PRIMARY KEY,
        nombre NVARCHAR(150) NOT NULL,
        telefono NVARCHAR(30) NULL,
        direccion NVARCHAR(MAX) NULL,
        referencia NVARCHAR(MAX) NULL,
        estado BIT NOT NULL DEFAULT 1,
        creado_en DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    );
END
GO

IF OBJECT_ID(N'dbo.productos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.productos (
        id_producto INT IDENTITY(1,1) PRIMARY KEY,
        nombre NVARCHAR(100) NOT NULL,
        precio DECIMAL(10,2) NOT NULL,
        categoria NVARCHAR(100) NULL,
        estado BIT NOT NULL DEFAULT 1,
        creado_en DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT CK_productos_precio CHECK (precio >= 0)
    );
END
GO

/* Llaves foráneas: se agregan después para evitar problemas por orden de creación */
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_cliente_dias_cliente')
BEGIN
    ALTER TABLE dbo.cliente_dias_visita
    ADD CONSTRAINT FK_cliente_dias_cliente
    FOREIGN KEY (id_cliente) REFERENCES dbo.clientes(id_cliente) ON DELETE CASCADE;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_jp_jornadas')
BEGIN
    ALTER TABLE dbo.jornada_productos
    ADD CONSTRAINT FK_jp_jornadas
    FOREIGN KEY (id_jornada) REFERENCES dbo.jornadas(id_jornada) ON DELETE CASCADE;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_jp_productos')
BEGIN
    ALTER TABLE dbo.jornada_productos
    ADD CONSTRAINT FK_jp_productos
    FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_ventas_jornadas')
BEGIN
    ALTER TABLE dbo.ventas
    ADD CONSTRAINT FK_ventas_jornadas
    FOREIGN KEY (id_jornada) REFERENCES dbo.jornadas(id_jornada);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_ventas_clientes')
BEGIN
    ALTER TABLE dbo.ventas
    ADD CONSTRAINT FK_ventas_clientes
    FOREIGN KEY (id_cliente) REFERENCES dbo.clientes(id_cliente);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_detalle_ventas')
BEGIN
    ALTER TABLE dbo.venta_detalle
    ADD CONSTRAINT FK_detalle_ventas
    FOREIGN KEY (id_venta) REFERENCES dbo.ventas(id_venta) ON DELETE CASCADE;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_detalle_productos')
BEGIN
    ALTER TABLE dbo.venta_detalle
    ADD CONSTRAINT FK_detalle_productos
    FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_clientes_estado' AND object_id = OBJECT_ID(N'dbo.clientes'))
    CREATE INDEX IX_clientes_estado ON dbo.clientes(estado);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_productos_estado' AND object_id = OBJECT_ID(N'dbo.productos'))
    CREATE INDEX IX_productos_estado ON dbo.productos(estado);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ventas_fecha' AND object_id = OBJECT_ID(N'dbo.ventas'))
    CREATE INDEX IX_ventas_fecha ON dbo.ventas(fecha_hora);
GO

/* Datos de prueba */
IF NOT EXISTS (SELECT 1 FROM dbo.productos)
BEGIN
    INSERT INTO dbo.productos (nombre, precio, categoria) VALUES
    (N'Pan francés', 0.15, N'Pan salado'),
    (N'Semita', 0.50, N'Pan dulce'),
    (N'Quesadilla', 1.00, N'Pan dulce'),
    (N'Marquesote', 0.75, N'Pan dulce'),
    (N'Pan con ajo', 0.35, N'Especial');
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.clientes)
BEGIN
    INSERT INTO dbo.clientes (nombre, telefono, direccion, referencia) VALUES
    (N'Tienda Don Pedro', N'7000-0001', N'Colonia Centro', N'Frente a la cancha'),
    (N'Tienda La Bendición', N'7000-0002', N'Barrio El Calvario', N'A la par de la farmacia'),
    (N'Comedor Lupita', N'7000-0003', N'Calle Principal', N'Esquina azul');

    INSERT INTO dbo.cliente_dias_visita (id_cliente, dia_semana) VALUES
    (1, N'Lunes'), (1, N'Miércoles'), (1, N'Viernes'),
    (2, N'Martes'), (2, N'Jueves'), (2, N'Sábado'),
    (3, N'Lunes'), (3, N'Martes'), (3, N'Miércoles'), (3, N'Jueves'), (3, N'Viernes'), (3, N'Sábado');
END
GO

/*
OPCIONAL: si después quieres usar usuario SQL en vez de Autenticación de Windows,
ejecuta esto manualmente quitando los comentarios y cambia la contraseña si quieres.

USE master;
GO
IF NOT EXISTS (SELECT 1 FROM sys.sql_logins WHERE name = N'PanaderiaAppUser')
BEGIN
    CREATE LOGIN PanaderiaAppUser WITH PASSWORD = 'Panaderia123*', CHECK_POLICY = OFF;
END
GO
USE PanaderiaDB;
GO
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'PanaderiaAppUser')
BEGIN
    CREATE USER PanaderiaAppUser FOR LOGIN PanaderiaAppUser;
    ALTER ROLE db_owner ADD MEMBER PanaderiaAppUser;
END
GO
*/

SELECT 'Base de datos PanaderiaDB creada correctamente' AS Mensaje;
