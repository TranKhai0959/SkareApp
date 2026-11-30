const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// 1. Lấy danh sách sản phẩm trong giỏ hàng
router.get('/cart', verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const query = `
      SELECT 
        ci.cart_id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.price,
        p.stock,
        p.image_url,
        (ci.quantity * p.price) AS subtotal
      FROM sales_management.cart_items ci
      JOIN product_catalog.products p ON ci.product_id = p.product_id
      WHERE ci.user_id = $1
      ORDER BY ci.cart_id DESC
    `;
    const { rows } = await pool.query(query, [userId]);

    const total_amount = rows.reduce((sum, item) => sum + Number(item.subtotal), 0);

    res.status(200).json({
      items: rows,
      total_amount
    });
  } catch (error) {
    console.error('Lỗi lấy giỏ hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi lấy giỏ hàng.' });
  }
});

// 2. Thêm sản phẩm vào giỏ hàng
router.post('/cart', verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { product_id, quantity = 1 } = req.body;

    if (!product_id || quantity <= 0) {
      return res.status(400).json({ message: 'Dữ liệu sản phẩm hoặc số lượng không hợp lệ.' });
    }

    // Kiểm tra sản phẩm và tồn kho
    const productRes = await pool.query(
      'SELECT product_id, name, stock FROM product_catalog.products WHERE product_id = $1',
      [product_id]
    );
    if (productRes.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    }

    const product = productRes.rows[0];

    // Kiểm tra sản phẩm đã có trong giỏ chưa
    const existingItem = await pool.query(
      'SELECT cart_id, quantity FROM sales_management.cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, product_id]
    );

    if (existingItem.rows.length > 0) {
      const newQuantity = existingItem.rows[0].quantity + Number(quantity);
      if (newQuantity > product.stock) {
        return res.status(400).json({ message: `Tồn kho chỉ còn ${product.stock} sản phẩm.` });
      }

      const updated = await pool.query(
        'UPDATE sales_management.cart_items SET quantity = $1 WHERE cart_id = $2 RETURNING *',
        [newQuantity, existingItem.rows[0].cart_id]
      );

      return res.status(200).json({
        message: 'Đã cập nhật số lượng sản phẩm trong giỏ hàng!',
        cart_item: updated.rows[0]
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({ message: `Tồn kho chỉ còn ${product.stock} sản phẩm.` });
    }

    const inserted = await pool.query(
      'INSERT INTO sales_management.cart_items (user_id, product_id, quantity) VALUES ($1, $2, $3) RETURNING *',
      [userId, product_id, quantity]
    );

    res.status(201).json({
      message: 'Đã thêm sản phẩm vào giỏ hàng!',
      cart_item: inserted.rows[0]
    });
  } catch (error) {
    console.error('Lỗi thêm giỏ hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi cập nhật giỏ hàng.' });
  }
});

// 3. Cập nhật số lượng hoặc xóa item khỏi giỏ hàng
router.put('/cart/:cartId', verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { cartId } = req.params;
    const { quantity } = req.body;

    if (quantity <= 0) {
      await pool.query(
        'DELETE FROM sales_management.cart_items WHERE cart_id = $1 AND user_id = $2',
        [cartId, userId]
      );
      return res.status(200).json({ message: 'Đã xóa sản phẩm khỏi giỏ hàng.' });
    }

    const updated = await pool.query(
      'UPDATE sales_management.cart_items SET quantity = $1 WHERE cart_id = $2 AND user_id = $3 RETURNING *',
      [quantity, cartId, userId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy mục giỏ hàng.' });
    }

    res.status(200).json({
      message: 'Cập nhật giỏ hàng thành công!',
      cart_item: updated.rows[0]
    });
  } catch (error) {
    console.error('Lỗi cập nhật giỏ hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi cập nhật giỏ hàng.' });
  }
});

// 4. Đặt hàng & Thanh toán (Dùng Transaction trừ tồn kho tự động)
router.post('/checkout', verifyToken, async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.user_id;
    const address = req.body.address || req.body.shipping_address;

    if (!address || address.trim() === '') {
      return res.status(400).json({ message: 'Vui lòng nhập địa chỉ giao hàng.' });
    }

    await client.query('BEGIN');

    // Lấy toàn bộ giỏ hàng hiện tại kèm giá và tồn kho
    const cartQuery = `
      SELECT 
        ci.cart_id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.price,
        p.stock
      FROM sales_management.cart_items ci
      JOIN product_catalog.products p ON ci.product_id = p.product_id
      WHERE ci.user_id = $1
      FOR UPDATE OF p
    `;
    const { rows: cartItems } = await client.query(cartQuery, [userId]);

    if (cartItems.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Giỏ hàng đang trống, không thể đặt hàng.' });
    }

    let totalAmount = 0;
    for (const item of cartItems) {
      if (item.quantity > item.stock) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: `Sản phẩm "${item.name}" không đủ tồn kho (còn ${item.stock}).`
        });
      }
      totalAmount += Number(item.price) * item.quantity;
    }

    // Tạo đơn hàng mới (khớp cột address và status = 'PENDING')
    const orderRes = await client.query(
      `INSERT INTO sales_management.orders (user_id, total_amount, address, status)
       VALUES ($1, $2, $3, 'PENDING')
       RETURNING *`,
      [userId, totalAmount, address.trim()]
    );
    const newOrder = orderRes.rows[0];

    // Lưu chi tiết đơn hàng & trừ tồn kho
    for (const item of cartItems) {
      await client.query(
        `INSERT INTO sales_management.order_items (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [newOrder.order_id, item.product_id, item.quantity, item.price]
      );

      await client.query(
        `UPDATE product_catalog.products
         SET stock = stock - $1
         WHERE product_id = $2`,
        [item.quantity, item.product_id]
      );
    }

    // Xóa giỏ hàng sau khi đặt thành công
    await client.query('DELETE FROM sales_management.cart_items WHERE user_id = $1', [userId]);

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Đặt hàng thành công!',
      order: newOrder,
      items: cartItems.map((i) => ({
        product_id: i.product_id,
        name: i.name,
        quantity: i.quantity,
        unit_price: i.price
      }))
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Lỗi thanh toán đơn hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi xử lý đặt hàng.' });
  } finally {
    client.release();
  }
});

// 5. Xem lịch sử đơn hàng của khách hàng
router.get('/my-orders', verifyToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { rows: orders } = await pool.query(
      'SELECT * FROM sales_management.orders WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    for (const order of orders) {
      const { rows: items } = await pool.query(
        `SELECT oi.*, p.name, p.image_url
         FROM sales_management.order_items oi
         LEFT JOIN product_catalog.products p ON oi.product_id = p.product_id
         WHERE oi.order_id = $1`,
        [order.order_id]
      );
      order.items = items;
    }

    res.status(200).json(orders);
  } catch (error) {
    console.error('Lỗi lấy danh sách đơn hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi lấy lịch sử đơn hàng.' });
  }
});

// 6. [ADMIN] Lấy toàn bộ đơn hàng
router.get('/admin/all', verifyToken, isAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT o.*, u.full_name, u.email, u.phone
      FROM sales_management.orders o
      JOIN users_management.users u ON o.user_id = u.user_id
      ORDER BY o.created_at DESC
    `);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Lỗi admin lấy đơn hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi lấy danh sách đơn hàng.' });
  }
});

// 7. [ADMIN] Cập nhật trạng thái đơn hàng
router.patch('/admin/:orderId/status', verifyToken, isAdmin, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const validStatuses = ['PENDING', 'SHIPPING', 'DELIVERED', 'CANCELLED'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Trạng thái đơn hàng không hợp lệ.' });
    }

    const updated = await pool.query(
      'UPDATE sales_management.orders SET status = $1 WHERE order_id = $2 RETURNING *',
      [status, orderId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }

    res.status(200).json({
      message: 'Cập nhật trạng thái đơn hàng thành công!',
      order: updated.rows[0]
    });
  } catch (error) {
    console.error('Lỗi cập nhật trạng thái đơn hàng:', error);
    res.status(500).json({ message: 'Lỗi server khi cập nhật trạng thái đơn hàng.' });
  }
});

module.exports = router;