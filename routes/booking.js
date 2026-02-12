const express = require("express");
const router = express.Router();
const controller = require("../controllers/bookingController");

router.post("/book", controller.createBooking);
router.get("/assign/:city", controller.assignPartner);
router.post("/payment-webhook", controller.paymentWebhook);
router.post("/cancel", controller.cancelBooking);

module.exports = router;