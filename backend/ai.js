const { GoogleGenerativeAI } = require('@google/generative-ai');

const API_KEY = process.env.GEMINI_API_KEY || '';

const PRESCRIPTION_PROMPT = `You are a medical AI assistant specialized in reading prescriptions.
Analyze this prescription image and extract ALL medicines with their details.

Return ONLY a valid JSON object in this exact format (no markdown, no extra text):
{
  "medicines": [
    {
      "name": "Medicine Name",
      "generic": "Generic/Chemical Name if visible",
      "dosage": "e.g. 500mg",
      "frequency": "e.g. Twice daily",
      "duration": "e.g. 7 days",
      "instructions": "e.g. Take after food",
      "notes": "any other instructions"
    }
  ],
  "doctorName": "Doctor name if visible",
  "patientName": "Patient name if visible",
  "prescriptionDate": "Date if visible",
  "diagnosis": "Diagnosis or reason if visible",
  "rawText": "Full verbatim text extracted from the prescription"
}

If a field is not visible, use null. Extract every single medicine you can see.`;

const CHAT_PROMPT = (patientContext, question) =>
    `You are a helpful medical AI assistant for the HealthTrack platform.

Patient context: ${patientContext}

User question: ${question}

Provide a helpful, conversational response. Be accurate about medications but always remind the patient to consult their doctor for medical advice. Keep your response concise (2-4 sentences max).`;

exports.scanPrescription = async (imageBase64, mimeType) => {
    if (!API_KEY) {
        // Demo mode: simulate extraction without a real key
        console.log('[AI] No GEMINI_API_KEY set. Using demo mode.');
        return {
            medicines: [
                { name: 'Amoxicillin', generic: 'Amoxicillin trihydrate', dosage: '500mg', frequency: 'Three times daily', duration: '7 days', instructions: 'Take with food', notes: null },
                { name: 'Ibuprofen', generic: 'Ibuprofen', dosage: '400mg', frequency: 'Twice daily', duration: '5 days', instructions: 'Take after meals', notes: 'Avoid on empty stomach' }
            ],
            doctorName: 'Dr. Sample',
            patientName: null,
            prescriptionDate: new Date().toISOString().split('T')[0],
            diagnosis: 'Bacterial infection',
            rawText: '[Demo Mode — No GEMINI_API_KEY set. Add it to backend/.env to enable real scanning.]',
            _demo: true
        };
    }

    try {
        const genAI = new GoogleGenerativeAI(API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const imageData = {
            inlineData: {
                data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
                mimeType: mimeType || 'image/jpeg'
            }
        };

        const result = await model.generateContent([PRESCRIPTION_PROMPT, imageData]);
        const text = result.response.text().trim();

        // Strip markdown code blocks if Gemini wraps it
        const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        return JSON.parse(clean);
    } catch (err) {
        console.error('[AI] Prescription scan error:', err.message);
        throw new Error('AI scan failed: ' + err.message);
    }
};

exports.chat = async (question, patientContext = 'General patient') => {
    if (!API_KEY) {
        return {
            reply: `Demo mode: I cannot answer without a Gemini API key. Add GEMINI_API_KEY to backend/.env to enable AI chat. Your question was: "${question}"`
        };
    }

    try {
        const genAI = new GoogleGenerativeAI(API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(CHAT_PROMPT(patientContext, question));
        return { reply: result.response.text().trim() };
    } catch (err) {
        throw new Error('AI chat error: ' + err.message);
    }
};
