const express = require('express');
const router = express.Router();
const controller = require('../controllers/ventasController');

router.get('/', controller.listarVentas);
router.post('/', controller.crearVenta);
router.delete('/:id', controller.eliminarVenta);

module.exports = router;
