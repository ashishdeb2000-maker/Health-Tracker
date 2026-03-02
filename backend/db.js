const mongoose = require('mongoose');

// ─── CONNECTION ───────────────────────────────────────────────────────────────
const connect = async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/healthtrack';
    try {
        await mongoose.connect(uri);
        console.log(`[DB] Connected to MongoDB at ${uri}`);
    } catch (err) {
        console.error('[DB] Connection error:', err.message);
        process.exit(1);
    }
};

// ─── SCHEMAS & MODELS ─────────────────────────────────────────────────────────

const UserSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['patient', 'doctor'], default: 'patient' },
    createdAt: { type: Date, default: Date.now }
});

const ProfileSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    email: String,
    role: String,
    name: String,
    age: String,
    gender: String,
    bloodGroup: String,
    height: String,
    weight: String,
    phone: String,
    address: String,
    emergencyContact: String,
    allergies: String,
    conditions: String,
    createdAt: { type: Date, default: Date.now },
    updatedAt: Date
});

const RecordSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    type: String,
    title: String,
    description: String,
    fileData: String,
    fileType: String,
    date: String,
    createdAt: { type: Date, default: Date.now }
});

const VaccinationSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    name: String,
    date: String,
    nextDue: String,
    doctor: String,
    notes: String,
    createdAt: { type: Date, default: Date.now }
});

const MedicationSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    name: String,
    dosage: String,
    frequency: String,
    startDate: String,
    endDate: String,
    status: String,
    notes: String,
    createdAt: { type: Date, default: Date.now },
    updatedAt: Date
});

const VitalSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    recordedAt: { type: Date, default: Date.now }
}, { strict: false }); // allow any vital fields (bp, hr, temp, etc.)

const AppointmentSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    date: String,
    doctor: String,
    location: String,
    notes: String,
    status: { type: String, default: 'upcoming' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: Date
}, { strict: false });

const OTPSchema = new mongoose.Schema({
    doctorId: { type: String, required: true },
    patientId: { type: String, required: true },
    otp: String,
    expires: Date,
    used: { type: Boolean, default: false }
});

const ConsentSchema = new mongoose.Schema({
    doctorId: { type: String, required: true },
    patientId: { type: String, required: true },
    grantedAt: { type: Date, default: Date.now },
    expiresAt: Date
});

const PrescriptionSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, default: 'Document' },
    docType: { type: String, default: 'prescription' },  // prescription | lab_report | xray | other
    notes: String,
    imageData: String,   // base64-encoded image — omit from list queries
    imageType: String,   // MIME type, e.g. 'image/jpeg'
    date: String,        // ISO date string supplied by client
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Profile = mongoose.model('Profile', ProfileSchema);
const Record = mongoose.model('Record', RecordSchema);
const Vaccination = mongoose.model('Vaccination', VaccinationSchema);
const Medication = mongoose.model('Medication', MedicationSchema);
const Vital = mongoose.model('Vital', VitalSchema);
const Appointment = mongoose.model('Appointment', AppointmentSchema);
const OTP = mongoose.model('OTP', OTPSchema);
const Consent = mongoose.model('Consent', ConsentSchema);
const Prescription = mongoose.model('Prescription', PrescriptionSchema);

module.exports = { connect, User, Profile, Record, Vaccination, Medication, Vital, Appointment, OTP, Consent, Prescription };
