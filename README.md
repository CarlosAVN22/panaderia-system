# Sistema Panadería - modo fácil

Sistema web para controlar productos de panadería, clientes por día de visita, carga diaria de pan, ventas por cliente, descuento automático de inventario y exportación PDF.

Esta versión está pensada para que la usen personas mayores o personas que no quieren tantos pasos. El uso diario se resume en tres botones grandes:

1. **Cargar pan del día**
2. **Registrar venta**
3. **Reporte / PDF**

## Tecnologías

- Frontend: React + Vite + Bootstrap
- Backend: Node.js + Express
- Base de datos: SQL Server
- Administración de BD: SSMS

## 1. Crear la base de datos en SSMS

1. Abre SSMS.
2. Conéctate a tu servidor, por ejemplo:

```txt
LAPTOPCARLOS\SQLEXPRESS
```

3. Usa Autenticación de Windows.
4. Abre el archivo:

```txt
scripts/01_database_panaderia.sql
```

5. Ejecuta todo el script.
6. Debe crearse la base:

```txt
PanaderiaDB
```

## 2. Instalar dependencias con menos pasos

Puedes dar doble clic al archivo:

```txt
instalar.bat
```

Ese archivo instala backend y frontend automáticamente.

## 3. Iniciar el sistema con menos pasos

Después de instalar, puedes dar doble clic al archivo:

```txt
iniciar.bat
```

Se abrirán dos ventanas:

- Backend en `http://localhost:3001`
- Frontend en `http://localhost:5173`

Abre el navegador en:

```txt
http://localhost:5173
```

## 4. Instalación manual, por si lo prefieres

### Backend

Abre PowerShell o CMD dentro de la carpeta `backend`.

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

El backend debe quedar corriendo en:

```txt
http://localhost:3001
```

Puedes probar:

```txt
http://localhost:3001/api/health
```

### Frontend

En otra ventana de PowerShell o CMD:

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

El frontend debe abrirse en:

```txt
http://localhost:5173
```

## 5. Conexión por Windows Auth

El `.env.example` ya viene listo para Autenticación de Windows:

```env
DB_AUTH=windows
DB_SERVER=LAPTOPCARLOS\SQLEXPRESS
DB_DATABASE=PanaderiaDB
```

Si tu servidor tiene otro nombre, cambia `DB_SERVER` por el que aparece en SSMS.

## 6. Si Windows Auth te da problema

Puedes usar usuario SQL. En el script SQL hay una sección opcional comentada para crear:

```txt
Usuario: PanaderiaAppUser
Contraseña: Panaderia123*
```

Después en `.env` cambia:

```env
DB_AUTH=sql
DB_USER=PanaderiaAppUser
DB_PASSWORD=Panaderia123*
```

## 7. Orden de uso del sistema

### Configuración inicial

Esto solo se hace al inicio o cuando haya cambios:

1. Entra a **Productos** y registra los panes.
2. Entra a **Clientes** y registra clientes con sus días de visita.

### Uso diario

1. Entra a **Cargar pan del día** y escribe cuánto pan sale a vender.
2. Entra a **Vender** y registra las ventas tocando botones grandes.
3. En **Vender** también puedes exportar el reporte del día a PDF.

## 8. Archivos importantes

```txt
scripts/01_database_panaderia.sql       Script completo para SSMS
backend/src/config/db.js                Conexión SQL Server
backend/src/controllers                 Lógica del sistema
frontend/src/pages                      Pantallas principales
```

## 9. Nota importante

No subas la carpeta `node_modules` a GitHub. Solo sube el código. Las dependencias se instalan con `npm install` o con `instalar.bat`.

## Historial y cambio automático de día

El sistema trabaja por fecha. Cada día se crea una jornada diferente, por eso las ventas de ayer no se mezclan con las ventas de hoy.

- Al abrir el sistema hoy, se carga la fecha actual de El Salvador.
- Al día siguiente, el sistema abre una jornada nueva para ese nuevo día.
- Las ventas anteriores quedan guardadas.
- Para revisar días anteriores usa la pantalla **Historial**.
- Si la computadora queda encendida toda la noche con el sistema abierto, presiona **Actualizar** o recarga la página para tomar la fecha nueva.

