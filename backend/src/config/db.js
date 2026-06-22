require('dotenv').config();

const authMode = (process.env.DB_AUTH || 'windows').toLowerCase();
const sql = authMode === 'windows' ? require('mssql/msnodesqlv8') : require('mssql');

function boolFromEnv(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  return String(value).toLowerCase() === 'true';
}

function buildSqlAuthConfig() {
  const rawServer = process.env.DB_SERVER || 'localhost';
  const [serverName, instanceName] = rawServer.includes('\\')
    ? rawServer.split('\\')
    : [rawServer, undefined];

  return {
    server: serverName,
    database: process.env.DB_DATABASE || 'PanaderiaDB',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
      instanceName,
      encrypt: boolFromEnv(process.env.DB_ENCRYPT, false),
      trustServerCertificate: boolFromEnv(process.env.DB_TRUST_SERVER_CERTIFICATE, true)
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };
}

function buildWindowsAuthConfig() {
  return {
    server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS',
    database: process.env.DB_DATABASE || 'PanaderiaDB',
    driver: 'msnodesqlv8',
    options: {
      trustedConnection: true,
      encrypt: boolFromEnv(process.env.DB_ENCRYPT, false),
      trustServerCertificate: boolFromEnv(process.env.DB_TRUST_SERVER_CERTIFICATE, true)
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };
}

const config = authMode === 'windows' ? buildWindowsAuthConfig() : buildSqlAuthConfig();

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log(`Conectado a SQL Server usando ${authMode === 'windows' ? 'Windows Auth' : 'SQL Auth'}`);
    return pool;
  })
  .catch((error) => {
    console.error('Error conectando a SQL Server:', error.message);
    throw error;
  });

module.exports = {
  sql,
  poolPromise
};
