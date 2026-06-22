const express = require('express');
const router = express.Router();
const controller = require('../controllers/productosController');

router.get('/', controller.listarProductos);
router.post('/', controller.crearProducto);
router.put('/:id', controller.actualizarProducto);
router.delete('/:id', controller.eliminarProducto);

module.exports = router;
