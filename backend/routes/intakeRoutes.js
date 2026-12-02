const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
  submitKioskSession,
  uploadDocumentsByToken,
  whatsappWebhook,
} = require('../controllers/intakeController');

router.post('/submit', upload.array('documents', 5), submitKioskSession);
router.post('/upload-by-token/:token', upload.array('documents', 5), uploadDocumentsByToken);
router.post('/whatsapp-webhook', whatsappWebhook);

module.exports = router;
