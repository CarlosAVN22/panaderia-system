const express = require('express');
const router = express.Router();
const controller = require('../controllers/jornadasController');

router.post('/abrir', controller.abrirJornada);
router.get('/por-fecha', controller.obtenerJornadaPorFecha);
router.get('/:id/productos', controller.listarProductosJornada);
router.post('/:id/productos', controller.guardarProductoJornada);

module.exports = router;
