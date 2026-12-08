/**
 * Seed Script — Creates pre-verified users for all roles
 * Run: node seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/blood-donor-platform';

const seedUsers = [
  // ──────────────── DONORS ────────────────
  {
    name: 'Ravi Kumar',
    email: 'donor1@bloodlink.com',
    phone: '9000000001',
    password: 'Donor@123',
    role: 'donor',
    bloodGroup: 'O+',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    isAvailable: true,
    totalDonations: 12,
    reliabilityScore: 98,
    positiveFeedback: 11,
    negativeFeedback: 0,
    location: {
      type: 'Point',
      coordinates: [80.2707, 13.0827], // Chennai
      address: 'T Nagar, Chennai, Tamil Nadu',
    },
    documents: [
      { type: 'medical_certificate', url: 'https://example.com/doc1.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Priya Sharma',
    email: 'donor2@bloodlink.com',
    phone: '9000000002',
    password: 'Donor@123',
    role: 'donor',
    bloodGroup: 'A+',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    isAvailable: true,
    totalDonations: 5,
    reliabilityScore: 100,
    positiveFeedback: 5,
    negativeFeedback: 0,
    location: {
      type: 'Point',
      coordinates: [77.5946, 12.9716], // Bangalore
      address: 'Koramangala, Bengaluru, Karnataka',
    },
    documents: [
      { type: 'medical_certificate', url: 'https://example.com/doc2.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Arun Patel',
    email: 'donor3@bloodlink.com',
    phone: '9000000003',
    password: 'Donor@123',
    role: 'donor',
    bloodGroup: 'B+',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    isAvailable: true,
    totalDonations: 8,
    reliabilityScore: 95,
    positiveFeedback: 7,
    negativeFeedback: 1,
    location: {
      type: 'Point',
      coordinates: [72.8777, 19.076], // Mumbai
      address: 'Andheri West, Mumbai, Maharashtra',
    },
    documents: [
      { type: 'medical_certificate', url: 'https://example.com/doc3.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Deepa Reddy',
    email: 'donor4@bloodlink.com',
    phone: '9000000004',
    password: 'Donor@123',
    role: 'donor',
    bloodGroup: 'AB+',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    isAvailable: false,
    totalDonations: 3,
    reliabilityScore: 90,
    location: {
      type: 'Point',
      coordinates: [78.4867, 17.385], // Hyderabad
      address: 'Banjara Hills, Hyderabad, Telangana',
    },
    documents: [
      { type: 'medical_certificate', url: 'https://example.com/doc4.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Suresh Nair',
    email: 'donor5@bloodlink.com',
    phone: '9000000005',
    password: 'Donor@123',
    role: 'donor',
    bloodGroup: 'O-',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    isAvailable: true,
    totalDonations: 20,
    reliabilityScore: 100,
    positiveFeedback: 20,
    negativeFeedback: 0,
    location: {
      type: 'Point',
      coordinates: [76.2711, 9.9312], // Kochi
      address: 'Ernakulam, Kochi, Kerala',
    },
    documents: [
      { type: 'medical_certificate', url: 'https://example.com/doc5.pdf', status: 'approved' },
    ],
  },

  // ──────────────── REQUESTERS ────────────────
  {
    name: 'Meena Devi',
    email: 'requester1@bloodlink.com',
    phone: '9000000011',
    password: 'Requester@123',
    role: 'requester',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [80.2707, 13.0827], // Chennai
      address: 'Adyar, Chennai, Tamil Nadu',
    },
    documents: [
      { type: 'hospital_document', url: 'https://example.com/req1.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Vikram Singh',
    email: 'requester2@bloodlink.com',
    phone: '9000000012',
    password: 'Requester@123',
    role: 'requester',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [77.209, 28.6139], // Delhi
      address: 'Connaught Place, New Delhi',
    },
    documents: [
      { type: 'hospital_document', url: 'https://example.com/req2.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Lakshmi Iyer',
    email: 'requester3@bloodlink.com',
    phone: '9000000013',
    password: 'Requester@123',
    role: 'requester',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [77.5946, 12.9716], // Bangalore
      address: 'Indiranagar, Bengaluru, Karnataka',
    },
  },

  // ──────────────── HOSPITALS ────────────────
  {
    name: 'Dr. Ram Mohan',
    email: 'hospital1@bloodlink.com',
    phone: '9000000021',
    password: 'Hospital@123',
    role: 'hospital',
    hospitalName: 'Apollo Hospital Chennai',
    licenseNumber: 'TN-MED-2024-001',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [80.2574, 13.069], // Chennai
      address: 'Greams Road, Chennai, Tamil Nadu 600006',
    },
    documents: [
      { type: 'license', url: 'https://example.com/hosp1.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Dr. Sunita Rao',
    email: 'hospital2@bloodlink.com',
    phone: '9000000022',
    password: 'Hospital@123',
    role: 'hospital',
    hospitalName: 'Fortis Hospital Bangalore',
    licenseNumber: 'KA-MED-2024-002',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [77.6096, 12.9352], // Bangalore
      address: 'Bannerghatta Road, Bengaluru, Karnataka',
    },
    documents: [
      { type: 'license', url: 'https://example.com/hosp2.pdf', status: 'approved' },
    ],
  },
  {
    name: 'Dr. Anand Gupta',
    email: 'hospital3@bloodlink.com',
    phone: '9000000023',
    password: 'Hospital@123',
    role: 'hospital',
    hospitalName: 'Max Super Speciality Delhi',
    licenseNumber: 'DL-MED-2024-003',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [77.1854, 28.6508], // Delhi
      address: 'Saket, New Delhi 110017',
    },
    documents: [
      { type: 'license', url: 'https://example.com/hosp3.pdf', status: 'approved' },
    ],
  },

  // ──────────────── ADMIN ────────────────
  {
    name: 'System Admin',
    email: 'admin@bloodlink.com',
    phone: '9000000099',
    password: 'Admin@123',
    role: 'admin',
    verificationStatus: 'approved',
    emailVerified: true,
    phoneVerified: true,
    accountStatus: 'active',
    location: {
      type: 'Point',
      coordinates: [80.2707, 13.0827],
      address: 'BloodLink HQ, Chennai, Tamil Nadu',
    },
  },
];

async function seed() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    let created = 0;
    let skipped = 0;

    for (const userData of seedUsers) {
      // Check if user already exists
      const exists = await User.findOne({
        $or: [{ email: userData.email }, { phone: userData.phone }],
      });

      if (exists) {
        console.log(`⏭️  Skipped (already exists): ${userData.email} [${userData.role}]`);
        skipped++;
        continue;
      }

      await User.create(userData);
      console.log(`✅ Created: ${userData.name} — ${userData.email} [${userData.role}] ${userData.bloodGroup || ''}`);
      created++;
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`🎉 Seeding complete! Created: ${created}, Skipped: ${skipped}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔑 Login Credentials:');
    console.log('┌─────────────┬──────────────────────────────┬──────────────────┐');
    console.log('│ Role        │ Email                        │ Password         │');
    console.log('├─────────────┼──────────────────────────────┼──────────────────┤');
    console.log('│ Donor       │ donor1@bloodlink.com         │ Donor@123        │');
    console.log('│ Donor       │ donor2@bloodlink.com         │ Donor@123        │');
    console.log('│ Donor       │ donor3@bloodlink.com         │ Donor@123        │');
    console.log('│ Donor       │ donor4@bloodlink.com         │ Donor@123        │');
    console.log('│ Donor       │ donor5@bloodlink.com         │ Donor@123        │');
    console.log('│ Requester   │ requester1@bloodlink.com     │ Requester@123    │');
    console.log('│ Requester   │ requester2@bloodlink.com     │ Requester@123    │');
    console.log('│ Requester   │ requester3@bloodlink.com     │ Requester@123    │');
    console.log('│ Hospital    │ hospital1@bloodlink.com      │ Hospital@123     │');
    console.log('│ Hospital    │ hospital2@bloodlink.com      │ Hospital@123     │');
    console.log('│ Hospital    │ hospital3@bloodlink.com      │ Hospital@123     │');
    console.log('│ Admin       │ admin@bloodlink.com          │ Admin@123        │');
    console.log('└─────────────┴──────────────────────────────┴──────────────────┘');
    console.log('\n⚠️  All users are pre-verified. OTP is logged to console in dev mode.\n');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

seed();
