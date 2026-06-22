import React, { useState } from 'react';
import Dashboard from './pages/Dashboard.jsx';
import Productos from './pages/Productos.jsx';
import Clientes from './pages/Clientes.jsx';
import Jornada from './pages/Jornada.jsx';
import Ventas from './pages/Ventas.jsx';
import Historial from './pages/Historial.jsx';

const pages = {
  dashboard: {
    title: 'Inicio',
    shortTitle: 'Inicio',
    icon: '🏠',
    subtitle: 'Pantalla principal con accesos grandes y resumen del día.',
    component: Dashboard
  },
  jornada: {
    title: 'Cargar pan del día',
    shortTitle: 'Cargar pan',
    icon: '🥖',
    subtitle: 'Escribe cuánto pan sale a vender hoy y guarda todo de una vez.',
    component: Jornada
  },
  ventas: {
    title: 'Vender a cliente',
    shortTitle: 'Vender',
    icon: '🧾',
    subtitle: 'Selecciona cliente, toca los panes vendidos y registra la venta.',
    component: Ventas
  },
  historial: {
    title: 'Historial de días',
    shortTitle: 'Historial',
    icon: '📅',
    subtitle: 'Revisa ventas guardadas de hoy o de días anteriores.',
    component: Historial
  },
  productos: {
    title: 'Productos',
    shortTitle: 'Productos',
    icon: '🍞',
    subtitle: 'Agrega o edita los tipos de pan y sus precios.',
    component: Productos
  },
  clientes: {
    title: 'Clientes y rutas',
    shortTitle: 'Clientes',
    icon: '👥',
    subtitle: 'Agrega clientes y marca los días en que se visitan.',
    component: Clientes
  }
};

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const ActiveComponent = pages[activePage].component;

  const mainPages = ['dashboard', 'jornada', 'ventas', 'historial'];
  const setupPages = ['productos', 'clientes'];

  function renderNavButton(key) {
    const page = pages[key];
    return (
      <button
        key={key}
        className={`nav-btn ${activePage === key ? 'active' : ''}`}
        onClick={() => setActivePage(key)}
        type="button"
      >
        <span className="nav-icon">{page.icon}</span>
        <span>{page.shortTitle}</span>
      </button>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🥐</div>
          <div>
            <h1>Panadería</h1>
            <span>Modo fácil de reparto</span>
          </div>
        </div>

        <div className="nav-section-label">Uso diario</div>
        <nav className="nav-menu">
          {mainPages.map(renderNavButton)}
        </nav>

        <div className="nav-section-label mt-4">Configuración</div>
        <nav className="nav-menu">
          {setupPages.map(renderNavButton)}
        </nav>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <div>
            <h2>{pages[activePage].icon} {pages[activePage].title}</h2>
            <p>{pages[activePage].subtitle}</p>
          </div>
        </div>
        <ActiveComponent onNavigate={setActivePage} />
      </main>
    </div>
  );
}

export default App;
