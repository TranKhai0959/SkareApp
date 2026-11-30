const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');
const { evaluateSkinRule } = require('../utils/cosmeceuticalEngine');

const router = express.Router();

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'skin-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

async function runAnalysisPipeline(localFilePath, originalMimeType) {
  const formData = new FormData();
  formData.append('file', fs.createReadStream(localFilePath), {
    contentType: originalMimeType || 'image/jpeg',
  });

  const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
  const aiResponse = await axios.post(`${aiServiceUrl}/analyze`, formData, {
    headers: { ...formData.getHeaders() },
    timeout: 30000,
  });

  const aiAnalysis = aiResponse.data.analysis;
  const skinLabel = aiAnalysis.skin_type.label;
  const acneLabel = aiAnalysis.acne_level.label;

  const ruleResult = evaluateSkinRule(skinLabel, acneLabel);

  const productResult = await pool.query(
    `SELECT p.*, c.name AS category_name
     FROM product_catalog.products p
     LEFT JOIN product_catalog.categories c ON p.category_id = c.category_id
     WHERE (p.target_skin_type ILIKE $1 OR p.target_skin_type ILIKE 'All')
       AND p.stock > 0
     ORDER BY
       CASE
         WHEN p.target_skin_type ILIKE $1 AND p.target_acne_level ILIKE $2 THEN 0
         WHEN p.target_acne_level ILIKE $2 THEN 1
         ELSE 2
       END,
       p.product_id DESC
     LIMIT 8`,
    [ruleResult.skin_type, ruleResult.acne_level]
  );

  return {
    ai_metrics: aiAnalysis,
    rule_engine: ruleResult,
    recommended_products: productResult.rows,
  };
}

// 1. SOI DA CHO KHÁCH HÀNG TRÊN MOBILE APP: POST /api/ai/analyze
router.post('/analyze', verifyToken, upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Vui lòng tải lên hình ảnh khuôn mặt!' });
  }

  const publicImageUrl = `/uploads/${req.file.filename}`;

  try {
    const pipeline = await runAnalysisPipeline(req.file.path, req.file.mimetype);
    const { ai_metrics, rule_engine, recommended_products } = pipeline;

    const historyResult = await pool.query(
      `INSERT INTO ai_analysis.skin_analysis_history
       (user_id, image_url, skin_type, acne_level, advice_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        req.user.user_id,
        publicImageUrl,
        rule_engine.skin_type,
        rule_engine.acne_level,
        rule_engine.advice_text,
      ]
    );

    res.status(201).json({
      message: 'Phân tích da và tư vấn dược mỹ phẩm thành công!',
      analysis: historyResult.rows[0],
      confidence: {
        skin_confidence: ai_metrics.skin_type.confidence,
        skin_details: ai_metrics.skin_type.details,
        acne_confidence: ai_metrics.acne_level.confidence,
        acne_details: ai_metrics.acne_level.details,
      },
      cosmeceutical_advice: {
        summary: rule_engine.summary,
        recommended_actives: rule_engine.recommended_actives,
        avoid_actives: rule_engine.avoid_actives,
        routine: rule_engine.routine,
      },
      recommended_products,
    });
  } catch (error) {
    console.error('Lỗi phân tích da:', error.message);
    if (error.response) {
      return res.status(error.response.status).json({
        message: error.response.data.detail || 'Ảnh không hợp lệ hoặc không tìm thấy khuôn mặt.',
      });
    }
    res.status(502).json({
      message: 'Không kết nối được tới AI Service (kiểm tra lại server Python cổng 8000).',
    });
  }
});

// 2. SOI DA TẠI QUẦY POS CHO WEB ADMIN: POST /api/ai/pos-analyze
router.post('/pos-analyze', verifyToken, isAdmin, upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Vui lòng chụp hoặc chọn ảnh khách hàng!' });
  }

  try {
    const pipeline = await runAnalysisPipeline(req.file.path, req.file.mimetype);
    const { ai_metrics, rule_engine, recommended_products } = pipeline;

    res.json({
      message: 'Phân tích da tại quầy POS thành công!',
      image_url: `/uploads/${req.file.filename}`,
      skin_type: rule_engine.skin_type,
      acne_level: rule_engine.acne_level,
      confidence: {
        skin_confidence: ai_metrics.skin_type.confidence,
        acne_confidence: ai_metrics.acne_level.confidence,
      },
      cosmeceutical_advice: {
        summary: rule_engine.summary,
        recommended_actives: rule_engine.recommended_actives,
        avoid_actives: rule_engine.avoid_actives,
        routine: rule_engine.routine,
        full_text: rule_engine.advice_text,
      },
      recommended_products,
    });
  } catch (error) {
    console.error('Lỗi POS AI:', error.message);
    if (error.response) {
      return res.status(error.response.status).json({
        message: error.response.data.detail || 'Không nhận diện được khuôn mặt trong ảnh.',
      });
    }
    res.status(502).json({ message: 'Không kết nối được tới AI Service cổng 8000.' });
  }
});

// 3. LẤY LỊCH SỬ SOI DA CỦA KHÁCH HÀNG: GET /api/ai/history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM ai_analysis.skin_analysis_history
       WHERE user_id = $1
       ORDER BY analyzed_at DESC`,
      [req.user.user_id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Lỗi lấy lịch sử soi da:', error);
    res.status(500).json({ message: 'Lỗi server khi lấy lịch sử soi da.' });
  }
});

module.exports = router;