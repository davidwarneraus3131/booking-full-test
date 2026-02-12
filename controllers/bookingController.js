const db = require("../db");

// Problem 1: Slot Booking
exports.createBooking = async (req, res) => {
  const { partner_id, customer_id, slot_time } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      `SELECT id FROM bookings 
       WHERE partner_id=? AND slot_time=? FOR UPDATE`,
      [partner_id, slot_time]
    );

    if (rows.length > 0) {
      await conn.rollback();
      return res.status(400).json({ message: "Slot already booked" });
    }

    await conn.execute(
      `INSERT INTO bookings 
       (partner_id, customer_id, slot_time, status)
       VALUES (?,?,?,'active')`,
      [partner_id, customer_id, slot_time]
    );

    await conn.commit();
    res.json({ message: "Booking successful" });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};

// Problem 2: Partner Assignment
exports.assignPartner = async (req, res) => {
  const city = req.params.city;

  const [rows] = await db.execute(`
    SELECT p.id, COUNT(b.id) AS workload
    FROM partners p
    LEFT JOIN bookings b
      ON p.id = b.partner_id AND b.status='active'
    WHERE p.city=? AND p.is_active=1
    GROUP BY p.id
    ORDER BY workload ASC
    LIMIT 1
  `, [city]);

  if (!rows.length)
    return res.status(404).json({ message: "No partner available" });

  res.json({ partner_id: rows[0].id });
};

// Problem 3: Payment webhook
exports.paymentWebhook = async (req, res) => {
  const { payment_ref, booking_id, amount } = req.body;

  const [exists] = await db.execute(
    "SELECT id FROM payments WHERE payment_ref=?",
    [payment_ref]
  );

  if (exists.length > 0)
    return res.json({ message: "Duplicate ignored" });

  await db.execute(
    `INSERT INTO payments
     (payment_ref, booking_id, amount, status)
     VALUES (?,?,?,'success')`,
    [payment_ref, booking_id, amount]
  );

  await db.execute(
    "UPDATE bookings SET status='paid' WHERE id=?",
    [booking_id]
  );

  res.json({ message: "Payment recorded" });
};

// Problem 4: Cancellation
exports.cancelBooking = async (req, res) => {
  const { booking_id } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      "SELECT status FROM bookings WHERE id=?",
      [booking_id]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Booking not found" });
    }

    await conn.execute(
      "UPDATE bookings SET status='cancelled' WHERE id=?",
      [booking_id]
    );

    await conn.execute(
      "UPDATE payments SET status='refund_initiated' WHERE booking_id=?",
      [booking_id]
    );

    await conn.commit();
    res.json({ message: "Cancelled & refund started" });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};