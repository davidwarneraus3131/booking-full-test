Problem 1 – Slot Booking
--------------------------
Unique constraint on (partner_id, slot_time) prevents double booking.
Transactions and row locking ensure concurrency safety.

Problem 2 – Partner Assignment
--------------------------------
Partners filtered by city and lowest active bookings selected.

Problem 3 – Payment Webhook
----------------------------
payment_ref is unique so duplicate webhooks are ignored safely.

Problem 4 – Cancellation
--------------------------
Booking and payment updates executed in transaction to ensure consistency.

Problem 5 – Performance Optimization
--------------------------------------
- Indexed partner city and booking partner columns.
- Availability responses can be cached using Redis.
- Cache invalidated when booking created or cancelled.