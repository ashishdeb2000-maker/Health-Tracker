/**
 * HealthTrack Backend — API Test Suite
 * Uses Jest + Supertest against a real local MongoDB (healthtrack_test db).
 * Run: npm test
 */

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/healthtrack_test';
process.env.JWT_SECRET = 'test_secret';

const request = require('supertest');
const mongoose = require('mongoose');
const { app, connect } = require('../server');

// ─── FIXTURES ────────────────────────────────────────────────────────────────
const PATIENT = { email: 'patient_test@gmail.com', password: 'pass123', name: 'Test Patient' };
const DOCTOR = { email: 'doctor_test@gmail.com', password: 'pass123', name: 'Dr. Test' };

let patientToken = '';
let doctorToken = '';
let patientId = '';
let doctorId = '';

// ─── SETUP / TEARDOWN ────────────────────────────────────────────────────────
beforeAll(async () => {
    await connect();
    // Wipe test DB collections before every full run
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) await col.deleteMany({});
});

afterAll(async () => {
    // Clean up test data and close connection
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) await col.deleteMany({});
    await mongoose.connection.close();
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. HEALTH CHECK
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/health', () => {
    it('returns status ok', async () => {
        const res = await request(app).get('/api/health');
        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('ok');
        expect(res.body.timestamp).toBeDefined();
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. AUTH — SIGNUP
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/auth/signup', () => {
    it('registers a new patient', async () => {
        const res = await request(app).post('/api/auth/signup').send(PATIENT);
        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.role).toBe('patient');
        patientToken = res.body.token;
        patientId = res.body.user.id;
    });

    it('registers a new doctor (email contains "doctor")', async () => {
        const res = await request(app).post('/api/auth/signup').send(DOCTOR);
        expect(res.statusCode).toBe(201);
        expect(res.body.user.role).toBe('doctor');
        doctorToken = res.body.token;
        doctorId = res.body.user.id;
    });

    it('rejects duplicate email', async () => {
        const res = await request(app).post('/api/auth/signup').send(PATIENT);
        expect(res.statusCode).toBe(409);
    });

    it('rejects short password', async () => {
        const res = await request(app).post('/api/auth/signup').send({ email: 'new@gmail.com', password: '123' });
        expect(res.statusCode).toBe(400);
    });

    it('rejects missing email/password', async () => {
        const res = await request(app).post('/api/auth/signup').send({});
        expect(res.statusCode).toBe(400);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. AUTH — LOGIN
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
    it('logs in existing patient', async () => {
        const res = await request(app).post('/api/auth/login').send({ email: PATIENT.email, password: PATIENT.password });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
        patientToken = res.body.token; // refresh token
    });

    it('rejects wrong password', async () => {
        const res = await request(app).post('/api/auth/login').send({ email: PATIENT.email, password: 'wrong' });
        expect(res.statusCode).toBe(401);
    });

    it('rejects unknown email', async () => {
        const res = await request(app).post('/api/auth/login').send({ email: 'nobody@gmail.com', password: 'pass123' });
        expect(res.statusCode).toBe(404);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. AUTH — VERIFY TOKEN
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/auth/verify', () => {
    it('validates a good token', async () => {
        const res = await request(app).post('/api/auth/verify').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.valid).toBe(true);
    });

    it('rejects missing token', async () => {
        const res = await request(app).post('/api/auth/verify');
        expect(res.statusCode).toBe(401);
    });

    it('rejects bad token', async () => {
        const res = await request(app).post('/api/auth/verify').set('Authorization', 'Bearer badtoken');
        expect(res.statusCode).toBe(403);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. PROFILE
// ─────────────────────────────────────────────────────────────────────────────
describe('Profile API', () => {
    const profileData = { name: 'Test Patient', age: '25', gender: 'Male', bloodGroup: 'O+', phone: '01700000000' };

    it('GET /api/profile — returns profile', async () => {
        const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.userId).toBe(patientId);
    });

    it('PUT /api/profile — updates profile', async () => {
        const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${patientToken}`).send(profileData);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.profile.name).toBe('Test Patient');
        expect(res.body.profile.bloodGroup).toBe('O+');
    });

    it('POST /api/profile — upserts profile', async () => {
        const res = await request(app).post('/api/profile').set('Authorization', `Bearer ${patientToken}`).send({ ...profileData, age: '26' });
        expect(res.statusCode).toBe(200);
        expect(res.body.profile.age).toBe('26');
    });

    it('GET /api/profile — reflects updated data', async () => {
        const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.age).toBe('26');
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. RECORDS
// ─────────────────────────────────────────────────────────────────────────────
describe('Records API', () => {
    let recordId = '';

    it('GET /api/records — starts empty', async () => {
        const res = await request(app).get('/api/records').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/records — creates a record', async () => {
        const res = await request(app).post('/api/records').set('Authorization', `Bearer ${patientToken}`)
            .send({ type: 'Lab', title: 'Blood Test', description: 'CBC panel', date: '2026-01-01' });
        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.record.title).toBe('Blood Test');
        recordId = res.body.record.id;
    });

    it('GET /api/records — lists the created record', async () => {
        const res = await request(app).get('/api/records').set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.length).toBeGreaterThan(0);
        expect(res.body[0].title).toBe('Blood Test');
    });

    it('DELETE /api/records/:id — removes the record', async () => {
        const res = await request(app).delete(`/api/records/${recordId}`).set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('GET /api/records — empty after delete', async () => {
        const res = await request(app).get('/api/records').set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.length).toBe(0);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. VACCINATIONS
// ─────────────────────────────────────────────────────────────────────────────
describe('Vaccinations API', () => {
    let vaxId = '';

    it('GET /api/vaccinations — starts empty', async () => {
        const res = await request(app).get('/api/vaccinations').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/vaccinations — creates entry', async () => {
        const res = await request(app).post('/api/vaccinations').set('Authorization', `Bearer ${patientToken}`)
            .send({ name: 'COVID-19', date: '2025-01-10', nextDue: '2026-01-10', doctor: 'Dr. A', notes: 'Pfizer' });
        expect(res.statusCode).toBe(201);
        expect(res.body.vaccination.name).toBe('COVID-19');
        vaxId = res.body.vaccination.id;
    });

    it('GET /api/vaccinations — returns the entry', async () => {
        const res = await request(app).get('/api/vaccinations').set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.length).toBe(1);
    });

    it('DELETE /api/vaccinations/:id — deletes it', async () => {
        const res = await request(app).delete(`/api/vaccinations/${vaxId}`).set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. MEDICATIONS
// ─────────────────────────────────────────────────────────────────────────────
describe('Medications API', () => {
    let medId = '';

    it('GET /api/medications — starts empty', async () => {
        const res = await request(app).get('/api/medications').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/medications — creates medication', async () => {
        const res = await request(app).post('/api/medications').set('Authorization', `Bearer ${patientToken}`)
            .send({ name: 'Metformin', dosage: '500mg', frequency: 'Twice daily', startDate: '2026-01-01', status: 'active' });
        expect(res.statusCode).toBe(201);
        expect(res.body.medication.name).toBe('Metformin');
        medId = res.body.medication.id;
    });

    it('PUT /api/medications/:id — updates medication', async () => {
        const res = await request(app).put(`/api/medications/${medId}`).set('Authorization', `Bearer ${patientToken}`)
            .send({ dosage: '1000mg', status: 'active' });
        expect(res.statusCode).toBe(200);
        expect(res.body.medication.dosage).toBe('1000mg');
    });

    it('PUT /api/medications/:id — 404 for wrong id', async () => {
        const res = await request(app).put('/api/medications/bad_id').set('Authorization', `Bearer ${patientToken}`)
            .send({ dosage: '500mg' });
        expect(res.statusCode).toBe(404);
    });

    it('DELETE /api/medications/:id — deletes it', async () => {
        const res = await request(app).delete(`/api/medications/${medId}`).set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. VITALS
// ─────────────────────────────────────────────────────────────────────────────
describe('Vitals API', () => {
    let vitalId = '';

    it('GET /api/vitals — starts empty', async () => {
        const res = await request(app).get('/api/vitals').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/vitals — creates vital entry', async () => {
        const res = await request(app).post('/api/vitals').set('Authorization', `Bearer ${patientToken}`)
            .send({ bloodPressure: '120/80', heartRate: 72, temperature: 98.6, recordedAt: new Date().toISOString() });
        expect(res.statusCode).toBe(201);
        expect(res.body.vital.heartRate).toBe(72);
        vitalId = res.body.vital.id;
    });

    it('GET /api/vitals — returns the entry', async () => {
        const res = await request(app).get('/api/vitals').set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.length).toBe(1);
    });

    it('DELETE /api/vitals/:id — deletes it', async () => {
        const res = await request(app).delete(`/api/vitals/${vitalId}`).set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. APPOINTMENTS
// ─────────────────────────────────────────────────────────────────────────────
describe('Appointments API', () => {
    let apptId = '';

    it('GET /api/appointments — starts empty', async () => {
        const res = await request(app).get('/api/appointments').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/appointments — creates appointment', async () => {
        const res = await request(app).post('/api/appointments').set('Authorization', `Bearer ${patientToken}`)
            .send({ date: '2026-04-01', doctor: 'Dr. Smith', location: 'City Clinic', notes: 'Follow-up' });
        expect(res.statusCode).toBe(201);
        expect(res.body.appointment.status).toBe('upcoming');
        apptId = res.body.appointment.id;
    });

    it('PUT /api/appointments/:id — updates status', async () => {
        const res = await request(app).put(`/api/appointments/${apptId}`).set('Authorization', `Bearer ${patientToken}`)
            .send({ status: 'completed' });
        expect(res.statusCode).toBe(200);
        expect(res.body.appointment.status).toBe('completed');
    });

    it('PUT /api/appointments/:id — 404 for bad id', async () => {
        const res = await request(app).put('/api/appointments/bad_id').set('Authorization', `Bearer ${patientToken}`)
            .send({ status: 'cancelled' });
        expect(res.statusCode).toBe(404);
    });

    it('DELETE /api/appointments/:id — deletes it', async () => {
        const res = await request(app).delete(`/api/appointments/${apptId}`).set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. STATS
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/stats', () => {
    beforeAll(async () => {
        // Seed one record so counts are non-zero
        await request(app).post('/api/records').set('Authorization', `Bearer ${patientToken}`)
            .send({ type: 'Lab', title: 'Seed Record', date: '2026-01-01' });
        await request(app).post('/api/vitals').set('Authorization', `Bearer ${patientToken}`)
            .send({ heartRate: 80 });
    });

    it('returns correct counts and shape', async () => {
        const res = await request(app).get('/api/stats').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body).toMatchObject({
            recordCount: expect.any(Number),
            vaccinationCount: expect.any(Number),
            medicationCount: expect.any(Number),
            vitalCount: expect.any(Number),
            upcomingAppts: expect.any(Number),
            profileComplete: expect.any(Boolean),
        });
        expect(res.body.recordCount).toBeGreaterThan(0);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. DOCTOR ROUTES
// ─────────────────────────────────────────────────────────────────────────────
describe('Doctor API', () => {
    it('GET /api/doctor/patients — lists patients (doctor only)', async () => {
        const res = await request(app).get('/api/doctor/patients').set('Authorization', `Bearer ${doctorToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.some(p => p.email === PATIENT.email)).toBe(true);
    });

    it('GET /api/doctor/patients — 403 for patient role', async () => {
        const res = await request(app).get('/api/doctor/patients').set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(403);
    });

    it('POST /api/doctor/request-access — sends OTP for patient', async () => {
        const res = await request(app).post('/api/doctor/request-access').set('Authorization', `Bearer ${doctorToken}`)
            .send({ patientEmail: PATIENT.email });
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.patientId).toBeDefined();
    });

    it('POST /api/doctor/request-access — 404 for unknown patient', async () => {
        const res = await request(app).post('/api/doctor/request-access').set('Authorization', `Bearer ${doctorToken}`)
            .send({ patientEmail: 'nobody@gmail.com' });
        expect(res.statusCode).toBe(404);
    });

    it('POST /api/doctor/verify-otp — wrong OTP returns 401', async () => {
        const res = await request(app).post('/api/doctor/verify-otp').set('Authorization', `Bearer ${doctorToken}`)
            .send({ patientId, otp: '000000' });
        expect(res.statusCode).toBe(401);
    });

    it('GET /api/doctor/patients/:id — 403 without consent', async () => {
        const res = await request(app).get(`/api/doctor/patients/${patientId}`).set('Authorization', `Bearer ${doctorToken}`);
        expect(res.statusCode).toBe(403);
        expect(res.body.requiresConsent).toBe(true);
    });

    describe('Full OTP consent flow', () => {
        let realOtp = '';

        it('seeds OTP directly in DB and verifies it', async () => {
            // Insert a fresh OTP directly so we know the code
            const OTP = mongoose.model('OTP');
            realOtp = '123456';
            await OTP.deleteMany({ doctorId, patientId });
            await OTP.create({
                doctorId,
                patientId,
                otp: realOtp,
                expires: new Date(Date.now() + 10 * 60 * 1000),
                used: false
            });

            // Verify with correct OTP
            const res = await request(app).post('/api/doctor/verify-otp').set('Authorization', `Bearer ${doctorToken}`)
                .send({ patientId, otp: realOtp });
            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.consentToken).toBeDefined();
        });

        it('GET /api/doctor/patients/:id — returns full data after consent', async () => {
            const res = await request(app).get(`/api/doctor/patients/${patientId}`).set('Authorization', `Bearer ${doctorToken}`);
            expect(res.statusCode).toBe(200);
            expect(res.body.profile).toBeDefined();
            expect(res.body.records).toBeDefined();
            expect(res.body.vaccinations).toBeDefined();
            expect(res.body.medications).toBeDefined();
            expect(res.body.vitals).toBeDefined();
            expect(res.body.appointments).toBeDefined();
            expect(res.body.consentExpiresAt).toBeDefined();
        });

        it('POST /api/doctor/verify-otp — OTP reuse returns 404 (already used)', async () => {
            const res = await request(app).post('/api/doctor/verify-otp').set('Authorization', `Bearer ${doctorToken}`)
                .send({ patientId, otp: realOtp });
            expect(res.statusCode).toBe(404); // used OTP is not found
        });
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 13. AUTH GUARD — unauthenticated requests
// ─────────────────────────────────────────────────────────────────────────────
describe('Auth Guard', () => {
    const protectedRoutes = [
        ['GET', '/api/profile'],
        ['GET', '/api/records'],
        ['GET', '/api/vaccinations'],
        ['GET', '/api/medications'],
        ['GET', '/api/vitals'],
        ['GET', '/api/appointments'],
        ['GET', '/api/stats'],
        ['GET', '/api/doctor/patients'],
        ['GET', '/api/prescriptions'],
    ];

    test.each(protectedRoutes)('%s %s returns 401 without token', async (method, route) => {
        const res = await request(app)[method.toLowerCase()](route);
        expect(res.statusCode).toBe(401);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 14. PRESCRIPTIONS
// ─────────────────────────────────────────────────────────────────────────────
describe('Prescriptions API', () => {
    let rxId = '';
    // A tiny valid base64 PNG (1×1 red pixel)
    const testImageB64 =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg==';

    it('GET /api/prescriptions — starts empty', async () => {
        const res = await request(app)
            .get('/api/prescriptions')
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBe(0);
    });

    it('POST /api/prescriptions — rejects missing imageData', async () => {
        const res = await request(app)
            .post('/api/prescriptions')
            .set('Authorization', `Bearer ${patientToken}`)
            .send({ title: 'Bad upload' });
        expect(res.statusCode).toBe(400);
    });

    it('POST /api/prescriptions — creates a prescription', async () => {
        const res = await request(app)
            .post('/api/prescriptions')
            .set('Authorization', `Bearer ${patientToken}`)
            .send({
                title: 'Test Prescription',
                notes: 'After meals',
                date: '2026-03-01',
                imageData: testImageB64,
                imageType: 'image/png',
            });
        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.prescription.title).toBe('Test Prescription');
        // imageData must NOT be returned in the create response
        expect(res.body.prescription.imageData).toBeUndefined();
        rxId = res.body.prescription.id;
    });

    it('GET /api/prescriptions — lists the prescription (no imageData)', async () => {
        const res = await request(app)
            .get('/api/prescriptions')
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.length).toBe(1);
        expect(res.body[0].title).toBe('Test Prescription');
        expect(res.body[0].imageData).toBeUndefined();
    });

    it('GET /api/prescriptions/:id — returns full image data', async () => {
        const res = await request(app)
            .get(`/api/prescriptions/${rxId}`)
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.imageData).toBe(testImageB64);
    });

    it('GET /api/prescriptions/:id — 404 for wrong id', async () => {
        const res = await request(app)
            .get('/api/prescriptions/bad_id_xyz')
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(404);
    });

    it('DELETE /api/prescriptions/:id — removes it', async () => {
        const res = await request(app)
            .delete(`/api/prescriptions/${rxId}`)
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('GET /api/prescriptions — empty after delete', async () => {
        const res = await request(app)
            .get('/api/prescriptions')
            .set('Authorization', `Bearer ${patientToken}`);
        expect(res.body.length).toBe(0);
    });
});

