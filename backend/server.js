require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Resend } = require('resend');
const { connect, User, Profile, Record, Vaccination, Medication, Vital, Appointment, OTP, Consent, Prescription } = require('./db');
const ai = require('./ai');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'healthtrack_jwt_secret_key_2025';

app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'] }));
app.use(express.json({ limit: '50mb' }));

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const isValidGmail = (e) => /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(e);

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ─── EMAIL (Resend API — free 100 emails/day) ────────────────────────────────
const sendOTPEmail = async (to, otp, doctorName) => {
    const RESEND_KEY = process.env.RESEND_API_KEY;

    if (!RESEND_KEY) {
        console.log(`\n╔══════════════════════════════════════════╗`);
        console.log(`║  [OTP CONSOLE DELIVERY — NO EMAIL KEY]  ║`);
        console.log(`║  Patient: ${to.padEnd(31)}║`);
        console.log(`║  Doctor:  ${doctorName.padEnd(31)}║`);
        console.log(`║  OTP:     ${otp.padEnd(31)}║`);
        console.log(`╚══════════════════════════════════════════╝\n`);
        return;
    }

    try {
        const resend = new Resend(RESEND_KEY);
        await resend.emails.send({
            from: 'HealthTrack <onboarding@resend.dev>',
            to,
            subject: 'HealthTrack — Doctor Access Consent OTP',
            html: `
                <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;background:#0D1628;color:#F1F5F9;border-radius:16px">
                    <h2 style="color:#818CF8;margin:0 0 8px">HealthTrack</h2>
                    <p style="color:#64748B;margin:0 0 24px;font-size:13px">Medical Intelligence Portal</p>
                    <p>Dr. <strong>${doctorName}</strong> is requesting access to your complete health history.</p>
                    <div style="background:#1E293B;border-radius:12px;padding:20px;text-align:center;margin:24px 0">
                        <div style="font-size:40px;font-weight:900;letter-spacing:8px;color:#818CF8">${otp}</div>
                        <div style="font-size:12px;color:#64748B;margin-top:8px">Valid for 10 minutes</div>
                    </div>
                    <p style="font-size:13px;color:#64748B">Share this OTP with Dr. ${doctorName} ONLY if you consent. Do not share with anyone else.</p>
                </div>
            `
        });
        console.log(`[EMAIL] OTP sent to ${to} via Resend.`);
    } catch (err) {
        console.error('[EMAIL] Resend failed:', err.message);
        console.log(`[OTP FALLBACK] To: ${to} | OTP: ${otp}`);
    }
};

// ─── AUTH MIDDLEWARE ──────────────────────────────────────────────────────────
const auth = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token required.' });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
        req.user = user;
        next();
    });
};

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) return res.status(403).json({ error: 'Access denied.' });
    next();
};

// ─── AUTH ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password, name } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });
        if (!isValidGmail(email)) return res.status(400).json({ error: 'Only Gmail accounts (@gmail.com) are allowed.' });
        if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

        const existing = await User.findOne({ email });
        if (existing) return res.status(409).json({ error: 'Account already exists.' });

        const hashedPassword = await bcrypt.hash(password, 12);
        const role = email.toLowerCase().includes('doctor') ? 'doctor' : 'patient';
        const userId = `uid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        await User.create({ id: userId, email, password: hashedPassword, role });
        await Profile.create({ userId, name: name || email.split('@')[0], email, role });

        const token = jwt.sign({ id: userId, email, role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ success: true, token, user: { id: userId, email, role, name: name || email.split('@')[0] } });
    } catch (err) {
        console.error('[SIGNUP]', err.message);
        res.status(500).json({ error: 'Signup failed.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!isValidGmail(email)) return res.status(400).json({ error: 'Only Gmail accounts are supported.' });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ error: 'No account found with this Gmail.' });
        if (!await bcrypt.compare(password, user.password)) return res.status(401).json({ error: 'Incorrect password.' });

        const profile = await Profile.findOne({ userId: user.id }) || {};
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ success: true, token, user: { id: user.id, email: user.email, role: user.role, name: profile.name || user.email.split('@')[0] } });
    } catch (err) {
        console.error('[LOGIN]', err.message);
        res.status(500).json({ error: 'Login failed.' });
    }
});

app.post('/api/auth/verify', auth, async (req, res) => {
    try {
        const profile = await Profile.findOne({ userId: req.user.id }) || {};
        res.json({ valid: true, user: { ...req.user, name: profile.name || req.user.email.split('@')[0] } });
    } catch (err) {
        res.status(500).json({ error: 'Verify failed.' });
    }
});

// ─── PROFILE ──────────────────────────────────────────────────────────────────
app.get('/api/profile', auth, async (req, res) => {
    try {
        const profile = await Profile.findOne({ userId: req.user.id });
        res.json(profile || { userId: req.user.id, email: req.user.email, role: req.user.role });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get profile.' });
    }
});

app.put('/api/profile', auth, async (req, res) => {
    try {
        const profile = await Profile.findOneAndUpdate(
            { userId: req.user.id },
            { ...req.body, userId: req.user.id, email: req.user.email, role: req.user.role, updatedAt: new Date() },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
        res.json({ success: true, profile });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});

app.post('/api/profile', auth, async (req, res) => {
    try {
        const profile = await Profile.findOneAndUpdate(
            { userId: req.user.id },
            { ...req.body, userId: req.user.id, email: req.user.email, role: req.user.role, updatedAt: new Date() },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
        res.json({ success: true, profile });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});

// ─── RECORDS ──────────────────────────────────────────────────────────────────
app.get('/api/records', auth, async (req, res) => {
    try {
        const records = await Record.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json(records);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get records.' });
    }
});

app.post('/api/records', auth, async (req, res) => {
    try {
        const record = await Record.create({
            id: `rec_${Date.now()}`,
            ...req.body,
            userId: req.user.id
        });
        res.status(201).json({ success: true, record });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create record.' });
    }
});

app.delete('/api/records/:id', auth, async (req, res) => {
    try {
        await Record.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete record.' });
    }
});

// ─── VACCINATIONS ─────────────────────────────────────────────────────────────
app.get('/api/vaccinations', auth, async (req, res) => {
    try {
        const vaccinations = await Vaccination.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(vaccinations);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get vaccinations.' });
    }
});

app.post('/api/vaccinations', auth, async (req, res) => {
    try {
        const vax = await Vaccination.create({
            id: `vax_${Date.now()}`,
            ...req.body,
            userId: req.user.id
        });
        res.status(201).json({ success: true, vaccination: vax });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create vaccination.' });
    }
});

app.delete('/api/vaccinations/:id', auth, async (req, res) => {
    try {
        await Vaccination.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete vaccination.' });
    }
});

// ─── MEDICATIONS ──────────────────────────────────────────────────────────────
app.get('/api/medications', auth, async (req, res) => {
    try {
        const medications = await Medication.find({ userId: req.user.id });
        res.json(medications);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get medications.' });
    }
});

app.post('/api/medications', auth, async (req, res) => {
    try {
        const med = await Medication.create({
            id: `med_${Date.now()}`,
            ...req.body,
            userId: req.user.id
        });
        res.status(201).json({ success: true, medication: med });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create medication.' });
    }
});

app.put('/api/medications/:id', auth, async (req, res) => {
    try {
        const med = await Medication.findOneAndUpdate(
            { id: req.params.id, userId: req.user.id },
            { ...req.body, updatedAt: new Date() },
            { returnDocument: 'after' }
        );
        if (!med) return res.status(404).json({ error: 'Not found.' });
        res.json({ success: true, medication: med });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update medication.' });
    }
});

app.delete('/api/medications/:id', auth, async (req, res) => {
    try {
        await Medication.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete medication.' });
    }
});

// ─── VITALS ───────────────────────────────────────────────────────────────────
app.get('/api/vitals', auth, async (req, res) => {
    try {
        const vitals = await Vital.find({ userId: req.user.id }).sort({ recordedAt: -1 });
        res.json(vitals);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get vitals.' });
    }
});

app.post('/api/vitals', auth, async (req, res) => {
    try {
        const vital = await Vital.create({
            id: `vital_${Date.now()}`,
            ...req.body,
            userId: req.user.id,
            recordedAt: req.body.recordedAt || new Date()
        });
        res.status(201).json({ success: true, vital });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create vital.' });
    }
});

app.delete('/api/vitals/:id', auth, async (req, res) => {
    try {
        await Vital.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete vital.' });
    }
});

// ─── APPOINTMENTS ─────────────────────────────────────────────────────────────
app.get('/api/appointments', auth, async (req, res) => {
    try {
        const appointments = await Appointment.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(appointments);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get appointments.' });
    }
});

app.post('/api/appointments', auth, async (req, res) => {
    try {
        const appt = await Appointment.create({
            id: `appt_${Date.now()}`,
            ...req.body,
            userId: req.user.id,
            status: req.body.status || 'upcoming'
        });
        res.status(201).json({ success: true, appointment: appt });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create appointment.' });
    }
});

app.put('/api/appointments/:id', auth, async (req, res) => {
    try {
        const appt = await Appointment.findOneAndUpdate(
            { id: req.params.id, userId: req.user.id },
            { ...req.body, updatedAt: new Date() },
            { returnDocument: 'after' }
        );
        if (!appt) return res.status(404).json({ error: 'Not found.' });
        res.json({ success: true, appointment: appt });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update appointment.' });
    }
});

app.delete('/api/appointments/:id', auth, async (req, res) => {
    try {
        await Appointment.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete appointment.' });
    }
});

// ─── STATS ────────────────────────────────────────────────────────────────────
app.get('/api/stats', auth, async (req, res) => {
    try {
        const uid = req.user.id;
        const [recs, vax, meds, vitals, appts, prof] = await Promise.all([
            Record.countDocuments({ userId: uid }),
            Vaccination.countDocuments({ userId: uid }),
            Medication.countDocuments({ userId: uid }),
            Vital.countDocuments({ userId: uid }),
            Appointment.countDocuments({ userId: uid, status: 'upcoming' }),
            Profile.findOne({ userId: uid })
        ]);
        const lastRecord = await Record.findOne({ userId: uid }).sort({ createdAt: -1 }).select('createdAt');
        res.json({
            recordCount: recs,
            vaccinationCount: vax,
            medicationCount: meds,
            vitalCount: vitals,
            upcomingAppts: appts,
            profileComplete: !!(prof?.name && prof?.age && prof?.bloodGroup),
            lastUpload: lastRecord?.createdAt || null
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get stats.' });
    }
});

// ─── PRESCRIPTIONS ───────────────────────────────────────────────────────────
// GET list — imageData excluded for fast loading
app.get('/api/prescriptions', auth, async (req, res) => {
    try {
        const prescriptions = await Prescription.find({ userId: req.user.id })
            .select('-imageData')
            .sort({ createdAt: -1 });
        res.json(prescriptions);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get prescriptions.' });
    }
});

// GET single — includes imageData for the viewer
app.get('/api/prescriptions/:id', auth, async (req, res) => {
    try {
        const prescription = await Prescription.findOne({ id: req.params.id, userId: req.user.id });
        if (!prescription) return res.status(404).json({ error: 'Prescription not found.' });
        res.json(prescription);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get prescription.' });
    }
});

// POST — upload a new document image
app.post('/api/prescriptions', auth, async (req, res) => {
    try {
        const { title, notes, date, imageData, imageType, docType } = req.body;
        if (!imageData) return res.status(400).json({ error: 'imageData is required.' });
        const prescription = await Prescription.create({
            id: `rx_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
            userId: req.user.id,
            title: title || `Document — ${new Date().toLocaleDateString()}`,
            docType: docType || 'prescription',
            notes: notes || '',
            date: date || new Date().toISOString().split('T')[0],
            imageData,
            imageType: imageType || 'image/jpeg',
        });
        res.status(201).json({ success: true, prescription: { ...prescription.toObject(), imageData: undefined } });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save document.' });
    }
});

// DELETE
app.delete('/api/prescriptions/:id', auth, async (req, res) => {
    try {
        await Prescription.deleteOne({ id: req.params.id, userId: req.user.id });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete prescription.' });
    }
});

// ─── AI — PRESCRIPTION SCAN ───────────────────────────────────────────────────
app.post('/api/ai/scan-prescription', auth, async (req, res) => {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) return res.status(400).json({ error: 'Image data required.' });
    try {
        const result = await ai.scanPrescription(imageBase64, mimeType);
        res.json({ success: true, ...result });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── AI — HEALTH CHAT ─────────────────────────────────────────────────────────
app.post('/api/ai/chat', auth, async (req, res) => {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: 'Question required.' });
    try {
        const [profile, meds] = await Promise.all([
            Profile.findOne({ userId: req.user.id }),
            Medication.find({ userId: req.user.id }).select('name')
        ]);
        const medNames = meds.map(m => m.name).join(', ') || 'None';
        const context = `Patient: ${profile?.name || 'Unknown'}, Age: ${profile?.age || '?'}, Blood Group: ${profile?.bloodGroup || '?'}, Conditions: ${profile?.conditions || 'None'}, Medications: ${medNames}`;
        const result = await ai.chat(question, context);
        res.json({ success: true, reply: result.reply });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DOCTOR — PATIENT LIST ────────────────────────────────────────────────────
app.get('/api/doctor/patients', auth, requireRole('doctor'), async (req, res) => {
    try {
        const patients = await User.find({ role: 'patient' });
        const data = await Promise.all(patients.map(async (p) => {
            const [prof, recs] = await Promise.all([
                Profile.findOne({ userId: p.id }),
                Record.find({ userId: p.id }).sort({ createdAt: -1 }).limit(1).select('createdAt')
            ]);
            return {
                id: p.id, email: p.email,
                name: prof?.name || p.email.split('@')[0],
                age: prof?.age, gender: prof?.gender, bloodGroup: prof?.bloodGroup,
                phone: prof?.phone, conditions: prof?.conditions,
                recordCount: await Record.countDocuments({ userId: p.id }),
                lastActivity: recs[0]?.createdAt || null
            };
        }));
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get patients.' });
    }
});

// ─── DOCTOR — REQUEST OTP CONSENT ────────────────────────────────────────────
app.post('/api/doctor/request-access', auth, requireRole('doctor'), async (req, res) => {
    try {
        const { patientEmail } = req.body;
        if (!patientEmail) return res.status(400).json({ error: 'Patient email required.' });

        const patient = await User.findOne({ email: patientEmail, role: 'patient' });
        if (!patient) return res.status(404).json({ error: 'No patient found with that email.' });

        const otp = generateOTP();
        const expires = new Date(Date.now() + 10 * 60 * 1000);

        // Remove old OTP for this pair and create new one
        await OTP.deleteMany({ doctorId: req.user.id, patientId: patient.id });
        await OTP.create({ doctorId: req.user.id, patientId: patient.id, otp, expires, used: false });

        const doctorProfile = await Profile.findOne({ userId: req.user.id });
        try {
            await sendOTPEmail(patient.email, otp, doctorProfile?.name || req.user.email);
        } catch (err) {
            console.error('[EMAIL] Send failed:', err.message);
        }

        const patientProfile = await Profile.findOne({ userId: patient.id });
        res.json({
            success: true,
            message: `OTP sent to patient's Gmail (${patientEmail}). Valid for 10 minutes.`,
            patientId: patient.id,
            patientName: patientProfile?.name || patient.email.split('@')[0]
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to request access.' });
    }
});

// ─── DOCTOR — VERIFY OTP & GET CONSENT TOKEN ─────────────────────────────────
app.post('/api/doctor/verify-otp', auth, requireRole('doctor'), async (req, res) => {
    try {
        const { patientId, otp } = req.body;
        if (!patientId || !otp) return res.status(400).json({ error: 'patientId and otp required.' });

        const rec = await OTP.findOne({ doctorId: req.user.id, patientId, used: false });
        if (!rec) return res.status(404).json({ error: 'No pending OTP for this patient.' });
        if (new Date() > new Date(rec.expires)) return res.status(410).json({ error: 'OTP has expired. Request a new one.' });
        if (rec.otp !== otp.toString()) return res.status(401).json({ error: 'Incorrect OTP.' });

        // Mark OTP used
        rec.used = true;
        await rec.save();

        // Store consent (24h)
        await Consent.findOneAndUpdate(
            { doctorId: req.user.id, patientId },
            { doctorId: req.user.id, patientId, grantedAt: new Date(), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
            { upsert: true }
        );

        const consentToken = jwt.sign({ doctorId: req.user.id, patientId, type: 'consent' }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ success: true, consentToken, message: 'Access granted for 24 hours.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to verify OTP.' });
    }
});

// ─── DOCTOR — FULL PATIENT HISTORY (requires consent) ────────────────────────
app.get('/api/doctor/patients/:id', auth, requireRole('doctor'), async (req, res) => {
    try {
        const patientId = req.params.id;

        const consent = await Consent.findOne({ doctorId: req.user.id, patientId });
        if (!consent || new Date() > new Date(consent.expiresAt)) {
            return res.status(403).json({ error: 'Access denied. Patient consent required.', requiresConsent: true });
        }

        const user = await User.findOne({ id: patientId });
        if (!user) return res.status(404).json({ error: 'Patient not found.' });

        const [profile, records, vaccinations, medications, vitals, appointments, prescriptions] = await Promise.all([
            Profile.findOne({ userId: patientId }),
            Record.find({ userId: patientId }).sort({ createdAt: -1 }),
            Vaccination.find({ userId: patientId }),
            Medication.find({ userId: patientId }),
            Vital.find({ userId: patientId }).sort({ recordedAt: -1 }),
            Appointment.find({ userId: patientId }).sort({ date: -1 }),
            Prescription.find({ userId: patientId }).sort({ createdAt: -1 })  // metadata only (imageData included so doctor can view)
        ]);

        res.json({
            profile: { ...(profile?.toObject() || {}), email: user.email },
            records, vaccinations, medications, vitals, appointments, prescriptions,
            consentExpiresAt: consent.expiresAt
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get patient data.' });
    }
});

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── START ────────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
    (async () => {
        await connect();
        app.listen(PORT, () => console.log(`HealthTrack API running on port ${PORT}`));
    })();
}

module.exports = { app, connect };
