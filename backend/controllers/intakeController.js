const QRCode = require('qrcode');
const Encounter = require('../models/Encounter');
const { analyzeMedicalDocument } = require('../services/geminiService');
const { detectRedFlags, buildStructuredSummary } = require('../services/aiEngine');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const PYTHON_AI_URL = process.env.PYTHON_AI_URL || 'http://localhost:8000';

/**
 * Shared helper: run 4-tier AI document analysis on an uploaded file
 * (Cloud Gemini/Groq -> CheXNet -> Local Heuristic Python Engine).
 */
async function analyzeSingleDocumentFile(file) {
  let aiResult = null;
  try {
    console.log(`[Tier 1-3] Analyzing document: ${file.originalname} (${file.mimetype})`);
    aiResult = await analyzeMedicalDocument(file.path, file.mimetype);
  } catch (err) {
    console.error(`[Tier 1-3] Cloud AI failed for ${file.originalname}:`, err.message);
  }

  const isPendingFallback = aiResult && aiResult.one_line_summary && aiResult.one_line_summary.includes('AI analysis pending');

  if ((!aiResult || isPendingFallback) && file.mimetype && file.mimetype.startsWith('image/')) {
    try {
      console.log(`[Tier 4a] Running CheXNet ML on: ${file.originalname}`);
      const formData = new FormData();
      formData.append('file', fs.createReadStream(file.path), {
        filename: file.originalname,
        contentType: file.mimetype
      });
      const chexRes = await axios.post(`${PYTHON_AI_URL}/api/ml/analyze-xray`, formData, {
        headers: formData.getHeaders(),
        timeout: 25000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      if (chexRes.data && chexRes.data.predicted_condition) {
        aiResult = chexRes.data;
        console.log(`[Tier 4a] CheXNet SUCCESS: ${aiResult.predicted_condition}`);
      }
    } catch (err) {
      console.warn(`[Tier 4a] CheXNet failed for ${file.originalname}:`, err.message);
    }
  }

  if (!aiResult || isPendingFallback) {
    try {
      console.log(`[Tier 4b] Running heuristic engine on: ${file.originalname}`);
      const formData = new FormData();
      formData.append('file', fs.createReadStream(file.path), {
        filename: file.originalname,
        contentType: file.mimetype
      });
      const localRes = await axios.post(`${PYTHON_AI_URL}/api/ai/analyze-document`, formData, {
        headers: formData.getHeaders(),
        timeout: 15000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      if (localRes.data) {
        aiResult = localRes.data;
        console.log(`[Tier 4b] Heuristic engine SUCCESS`);
      }
    } catch (err) {
      console.warn(`[Tier 4b] Heuristic engine also failed:`, err.message);
    }
  }

  return aiResult;
}

// ─── Generate walk-in patient ID ────────────────────────────────────────────────
// Registered patients pass their patientId; walk-ins get a W-YYYYMMDD-XXXX
function generateWalkInId() {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `W-${datePart}-${rand}`;
}

exports.submitKioskSession = async (req, res) => {
  try {
    const {
      fullName,
      age,
      gender,
      phone,
      abhaId,
      patientId,
      bloodGroup,
      chiefComplaint,
      symptoms,
      careMode = 'general',
      interviewAnswers
    } = req.body;

    // Parse symptoms & interview answers safely
    let parsedSymptoms = [];
    if (symptoms) {
      parsedSymptoms = typeof symptoms === 'string' ? JSON.parse(symptoms) : symptoms;
    }

    let parsedAnswers = {};
    if (interviewAnswers) {
      parsedAnswers = typeof interviewAnswers === 'string' ? JSON.parse(interviewAnswers) : interviewAnswers;
    }

    // 0. Resolve patient_id: use registered ID if provided, else generate walk-in ID
    const rawPatientId = (typeof patientId !== 'undefined' && patientId) ? patientId : (req.body && req.body.patientId);
    const resolvedPatientId = (rawPatientId && String(rawPatientId).trim()) ? String(rawPatientId).trim() : generateWalkInId();

    const isEmergency =
      req.body.isEmergency === 'true' ||
      req.body.isEmergency === true ||
      /^URGENT EMERGENCY/i.test(chiefComplaint || '');

    // 1. Generate Token Number (EMG-XXXX for Emergency, V-XXXX for standard OPD)
    const tokenNumber = (isEmergency ? 'EMG-' : 'V-') + Math.floor(1000 + Math.random() * 9000);

    // 2. Run Red Flag Detection on Chief Complaint & Acute Answers (exclude family_history)
    const acuteAnswers = Object.entries(parsedAnswers)
      .filter(([k]) => k !== 'family_history' && k !== 'past_surgical_history')
      .map(([, v]) => (Array.isArray(v) ? v.join(' ') : v));
    const combinedText = `${chiefComplaint || ''} ${acuteAnswers.join(' ')} ${parsedSymptoms.join(' ')}`;
    const redFlags = detectRedFlags(combinedText);
    if (isEmergency && !redFlags.includes('Emergency Fast-Track Alert')) {
      redFlags.unshift('Emergency Fast-Track Alert');
    }

    // 3. Build Structured HPI (SOCRATES + AYUSH)
    const structuredHpi = buildStructuredSummary(parsedAnswers, careMode);

    // 4. Process Multi-File Uploads with Gemini Multimodal AI
    const uploadedDocuments = [];
    const allSuspectedDiseases = [];
    const allKeywords = new Set();
    // Collect all document text for feeding into the Python ML keyword engine
    const documentFindings = [];
    let highestRiskScore = redFlags.length > 0 ? 85 : 15;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const aiResult = await analyzeSingleDocumentFile(file);

        if (aiResult) {
          // ── Update highest risk score ──────────────────────────────────────
          if (aiResult.risk_score && aiResult.risk_score > highestRiskScore) {
            highestRiskScore = aiResult.risk_score;
          }

          // ── Collect bullet point findings as keywords (FIXED: was aiResult.findings) ──
          if (Array.isArray(aiResult.essential_bullet_points)) {
            aiResult.essential_bullet_points.forEach((bp) => {
              const text = typeof bp === 'object' ? bp.text : bp;
              if (text) {
                allKeywords.add(text.slice(0, 60));
                documentFindings.push(text); // feed into ML keyword engine
              }
              // Auto-escalate risk based on RED flags from document analysis
              if (bp.flag === 'RED' && highestRiskScore < 80) highestRiskScore = 80;
              if (bp.flag === 'YELLOW' && highestRiskScore < 45) highestRiskScore = 45;
            });
          }

          // ── Collect full_report_text for NLP analysis ──────────────────────
          if (aiResult.full_report_text) {
            documentFindings.push(aiResult.full_report_text);
          }

          // ── Collect one_line_summary ───────────────────────────────────────
          if (aiResult.one_line_summary) {
            documentFindings.push(aiResult.one_line_summary);
          }

          // ── Collect predicted_condition ────────────────────────────────────
          if (aiResult.predicted_condition) {
            documentFindings.push(aiResult.predicted_condition);
          }

          // ── Collect suspected_conditions (FIXED: was aiResult.suspected_conditions but Gemini returned predicted_condition) ──
          if (Array.isArray(aiResult.suspected_conditions) && aiResult.suspected_conditions.length > 0) {
            aiResult.suspected_conditions.forEach((sc) => {
              allSuspectedDiseases.push({
                disease: sc.disease || sc.condition,
                confidence: sc.confidence || '85%',
                severity: sc.severity || (aiResult.risk_score >= 70 ? 'SEVERE' : 'MODERATE'),
                trigger: sc.trigger || aiResult.one_line_summary || 'Multimodal document analysis'
              });
            });
          } else if (aiResult.predicted_condition) {
            allSuspectedDiseases.push({
              disease: aiResult.predicted_condition,
              confidence: '85%',
              severity: aiResult.risk_score >= 70 ? 'SEVERE' : 'MODERATE',
              trigger: aiResult.one_line_summary || 'Multimodal document analysis'
            });
          }

          uploadedDocuments.push({
            filename: file.filename,
            original_name: file.originalname,
            file_path: `/uploads/${file.filename}`,
            mime_type: file.mimetype,
            doc_type: aiResult.doc_type || 'RADIOLOGY_XRAY',
            extracted_data: aiResult
          });
        }
      }
    }

    // 5. Call Python NLP on chief complaint
    let nlpKeywords = [];
    try {
      const nlpRes = await axios.post(`${PYTHON_AI_URL}/api/ai/analyze-complaint`, {
        text: chiefComplaint || ''
      });
      if (nlpRes.data && nlpRes.data.medical_terms) {
        nlpRes.data.medical_terms.forEach(t => allKeywords.add(t));
        nlpKeywords = nlpRes.data.medical_terms;
      }
    } catch (err) {
      console.log('Python NLP Engine offline or error:', err.message);
    }

    // 6. Call Python ML Keyword Flagging Engine
    //    Now includes ALL document findings text so the engine sees what's in reports
    let flaggedKeywords = [];
    let overallCondition = 'STABLE';
    let overallConditionColor = 'GREEN';
    try {
      const flagRes = await axios.post(`${PYTHON_AI_URL}/api/ai/flag-keywords`, {
        chief_complaint: chiefComplaint || '',
        interview_answers: parsedAnswers,
        symptoms: [
          ...parsedSymptoms,
          ...documentFindings   // <<< FIXED: feed document findings into ML engine
        ]
      });
      if (flagRes.data && flagRes.data.flagged_keywords) {
        flaggedKeywords = flagRes.data.flagged_keywords;
        overallCondition = flagRes.data.overall_condition || 'STABLE';
        overallConditionColor = flagRes.data.overall_color || 'GREEN';

        // Auto-escalate risk score based on ML engine assessment
        if (overallConditionColor === 'RED' && highestRiskScore < 75) {
          highestRiskScore = 80;
        } else if (overallConditionColor === 'YELLOW' && highestRiskScore < 45) {
          highestRiskScore = 50;
        }

        flaggedKeywords.forEach(k => allKeywords.add(k.keyword));
      }
    } catch (err) {
      console.log('Python Keyword Flagging Engine offline or error:', err.message);
    }

    // 7. Call Python Differential Diagnosis Prediction (incorporating HPI, symptoms, & scan findings)
    let aiDiagnoses = [];
    try {
      const diagRes = await axios.post(`${PYTHON_AI_URL}/api/ai/predict-diagnosis`, {
        socrates_data: structuredHpi,
        chief_complaint: chiefComplaint || '',
        symptoms: parsedSymptoms,
        document_findings: documentFindings
      });
      if (diagRes.data && diagRes.data.top_diagnoses) {
        aiDiagnoses = diagRes.data.top_diagnoses.map(d => ({
          disease: d.disease,
          confidence: `${Math.round(d.probability * 100)}%`,
          severity: d.probability > 0.8 ? 'HIGH' : 'MODERATE',
          trigger: d.rationale
        }));
      }
    } catch (err) {
      console.log('Python Diagnosis Engine offline or error:', err.message);
    }

    // 8. Determine Overall Risk Level
    let overallRisk = 'SAFE';
    if (highestRiskScore >= 75 || redFlags.length > 0) {
      overallRisk = 'SEVERE';
    } else if (highestRiskScore >= 45) {
      overallRisk = 'MODERATE';
    }

    // Merge AI diagnoses with document-extracted suspected conditions
    const finalSuspectedDiseases =
      aiDiagnoses.length > 0
        ? [...aiDiagnoses, ...allSuspectedDiseases]
        : allSuspectedDiseases.length > 0
          ? allSuspectedDiseases
          : [{ disease: chiefComplaint || 'General OPD Consultation', confidence: '80%', severity: overallRisk, trigger: 'Self-reported intake' }];

    // Deduplicate suspected diseases
    const seenDiseases = new Set();
    const uniqueDiseases = finalSuspectedDiseases.filter(d => {
      const key = (d.disease || '').toLowerCase();
      if (seenDiseases.has(key)) return false;
      seenDiseases.add(key);
      return true;
    });

    // Build rich clinical note
    const docSummaries = uploadedDocuments
      .map(d => d.extracted_data?.one_line_summary)
      .filter(Boolean)
      .join(' | ');

    const finalRisk = isEmergency ? 'SEVERE' : overallRisk;
    const finalRiskScore = isEmergency ? Math.max(highestRiskScore, 98) : highestRiskScore;
    const finalCondition = isEmergency ? 'CRITICAL' : overallCondition;
    const finalConditionColor = isEmergency ? 'RED' : overallConditionColor;

    const triageSummary = {
      risk_level: finalRisk,
      risk_score: finalRiskScore,
      red_flags: redFlags,
      suspected_diseases: uniqueDiseases,
      highlighted_keywords: Array.from(allKeywords),
      flagged_keywords: flaggedKeywords,
      overall_condition: finalCondition,
      overall_condition_color: finalConditionColor,
      document_count: uploadedDocuments.length,
      clinical_note: [
        `${finalRisk} priority OPD intake.`,
        `Care mode: ${isEmergency ? 'EMERGENCY FAST-TRACK' : careMode.toUpperCase()}.`,
        `Red flags detected: ${redFlags.length}.`,
        `AI condition assessment: ${finalCondition}.`,
        uploadedDocuments.length > 0 ? `Documents analyzed: ${uploadedDocuments.length}. Findings: ${docSummaries || 'See documents tab'}.` : '',
        `Chief complaint: "${chiefComplaint}".`
      ].filter(Boolean).join(' ')
    };

    // 9. Generate QR Code  ─ now includes patient_id so scanner can uniquely ID the patient
    const qrPayload = JSON.stringify({
      tokenNumber,
      patientId: resolvedPatientId,
      patientName: fullName,
      age,
      gender,
      abhaId: abhaId || null,
      riskLevel: finalRisk,
      timestamp: new Date().toISOString()
    });
    const qrCodeBase64 = await QRCode.toDataURL(qrPayload);

    // 10. Save Encounter to MongoDB
    const encounter = new Encounter({
      token_number: tokenNumber,
      patient: {
        patient_id: resolvedPatientId,
        full_name: fullName || 'Patient',
        age: Number(age) || 0,
        gender: gender || 'Male',
        phone: phone || '',
        abha_id: abhaId || null,
        blood_group: (typeof bloodGroup !== 'undefined' ? bloodGroup : (req.body && req.body.bloodGroup)) || ''
      },
      care_mode: careMode,
      chief_complaint: chiefComplaint || 'General Checkup',
      symptoms: parsedSymptoms,
      interview_answers: parsedAnswers,
      structured_hpi: structuredHpi,
      triage_summary: triageSummary,
      documents: uploadedDocuments,
      qr_code_data: qrCodeBase64,
      status: 'WAITING'
    });

    await encounter.save();

    return res.status(201).json({
      success: true,
      tokenNumber,
      patientId: resolvedPatientId,
      qrCodeBase64,
      sessionId: encounter._id,
      triage: triageSummary
    });
  } catch (err) {
    console.error('intakeController submit error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Attach analyzed documents to an existing encounter by Token (for layman mobile link / staff scan)
 */
async function attachFilesToEncounter(encounter, files) {
  const addedDocs = [];
  for (const file of files) {
    const aiResult = await analyzeSingleDocumentFile(file);
    const docEntry = {
      filename: file.filename,
      original_name: file.originalname,
      file_path: `/uploads/${file.filename}`,
      mime_type: file.mimetype || 'image/jpeg',
      doc_type: aiResult?.doc_type || 'RADIOLOGY_XRAY',
      extracted_data: aiResult || { one_line_summary: 'Uploaded via mobile/WhatsApp — ready for doctor review.' }
    };
    encounter.documents.push(docEntry);
    addedDocs.push(docEntry);

    if (aiResult?.risk_score && aiResult.risk_score > (encounter.triage_summary?.risk_score || 0)) {
      encounter.triage_summary.risk_score = aiResult.risk_score;
      if (aiResult.risk_score >= 75) encounter.triage_summary.risk_level = 'SEVERE';
      else if (aiResult.risk_score >= 45 && encounter.triage_summary.risk_level === 'SAFE') {
        encounter.triage_summary.risk_level = 'MODERATE';
      }
    }
  }
  encounter.triage_summary.document_count = encounter.documents.length;
  await encounter.save();
  return addedDocs;
}

exports.uploadDocumentsByToken = async (req, res) => {
  try {
    const token = (req.params.token || '').trim().toUpperCase();
    if (!token) return res.status(400).json({ success: false, message: 'Token number is required' });
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please attach at least one photo or report' });
    }

    const encounter = await Encounter.findOne({ token_number: token });
    if (!encounter) return res.status(404).json({ success: false, message: `Token ${token} not found` });

    const addedDocs = await attachFilesToEncounter(encounter, req.files);
    return res.json({
      success: true,
      tokenNumber: encounter.token_number,
      patientName: encounter.patient?.full_name,
      addedCount: addedDocs.length,
      totalDocuments: encounter.documents.length,
      documents: addedDocs,
      message: `${addedDocs.length} report(s) attached to ${encounter.token_number}.`
    });
  } catch (err) {
    console.error('uploadDocumentsByToken error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * WhatsApp Webhook (supports Twilio WhatsApp form-urlencoded OR JSON webhook)
 * Matches encounter by Token in message body (e.g. V-4821 / EMG-1234) or sender phone number.
 */
exports.whatsappWebhook = async (req, res) => {
  const isTwilio = typeof req.body?.From === 'string' || typeof req.body?.NumMedia !== 'undefined';
  const reply = (text, status = 200) => {
    if (isTwilio) {
      res.set('Content-Type', 'text/xml');
      return res.status(status).send(`<Response><Message>${text}</Message></Response>`);
    }
    return res.status(status).json({ success: status < 400, message: text });
  };

  try {
    const bodyText = String(req.body?.Body || req.body?.text || '').trim();
    const rawFrom = String(req.body?.From || req.body?.phone || '').replace(/^whatsapp:/i, '').trim();
    const tokenMatch = bodyText.match(/\b(?:EMG|V)-\d{4}\b/i);

    let encounter = null;
    if (tokenMatch) {
      encounter = await Encounter.findOne({ token_number: tokenMatch[0].toUpperCase() });
    }
    if (!encounter && rawFrom) {
      const last10 = rawFrom.replace(/\D/g, '').slice(-10);
      if (last10.length >= 6) {
        encounter = await Encounter.findOne({ 'patient.phone': new RegExp(`${last10}$`) }).sort({ created_at: -1 });
      }
    }

    if (!encounter) {
      return reply('VAIDYcare-AI: Could not find your check-in token. Please include your token (e.g., V-1234) in the WhatsApp message.');
    }

    const mediaCount = parseInt(req.body?.NumMedia || (req.body?.mediaUrl ? '1' : '0'), 10);
    if (!mediaCount || mediaCount <= 0) {
      return reply(`VAIDYcare-AI: Token ${encounter.token_number} found for ${encounter.patient?.full_name}. Please attach a photo or PDF of your report/prescription.`);
    }

    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const downloadedFiles = [];
    for (let i = 0; i < Math.min(mediaCount, 5); i++) {
      const mediaUrl = req.body[`MediaUrl${i}`] || req.body.mediaUrl;
      const mimeType = req.body[`MediaContentType${i}`] || req.body.mimeType || 'image/jpeg';
      if (!mediaUrl) continue;

      const ext = mimeType.includes('pdf') ? '.pdf' : mimeType.includes('png') ? '.png' : '.jpg';
      const filename = `wa-${Date.now()}-${i}${ext}`;
      const destPath = path.join(uploadDir, filename);

      const authHeader = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
        ? { Authorization: 'Basic ' + Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64') }
        : {};

      const fileRes = await axios.get(mediaUrl, { responseType: 'arraybuffer', headers: authHeader, timeout: 20000 });
      fs.writeFileSync(destPath, Buffer.from(fileRes.data));
      downloadedFiles.push({
        filename,
        originalname: filename,
        path: destPath,
        mimetype: mimeType
      });
    }

    if (downloadedFiles.length === 0) {
      return reply('VAIDYcare-AI: No readable media attachment found. Please send a clear photo or PDF.');
    }

    await attachFilesToEncounter(encounter, downloadedFiles);
    return reply(`VAIDYcare-AI: ${downloadedFiles.length} report(s) uploaded and analyzed for Token ${encounter.token_number} (${encounter.patient?.full_name}). Ready at Doctor Desk!`);
  } catch (err) {
    console.error('whatsappWebhook error:', err);
    return reply('VAIDYcare-AI: Error processing your report. Please try again or show it at the OPD desk.', 500);
  }
};