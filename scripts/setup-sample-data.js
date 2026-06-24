/**
 * Sample Data Setup Script
 * Run this to populate your Firebase database with sample data
 * Usage: node scripts/setup-sample-data.js
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
const serviceAccountPath = path.join(__dirname, '../serviceAccountKey.json');

// Note: You need to download serviceAccountKey.json from Firebase Console
// Go to Project Settings > Service Accounts > Generate new private key

try {
  admin.initializeApp({
    credential: admin.credential.cert(require(serviceAccountPath)),
    databaseURL: process.env.FIREBASE_DATABASE_URL,
  });
} catch (error) {
  console.log(
    'Note: This script requires serviceAccountKey.json for server-side operations.'
  );
  console.log('For development, use the Firebase Console to manually add data.');
  process.exit(0);
}

const db = admin.firestore();
const auth = admin.auth();

async function setupSampleData() {
  try {
    console.log('Setting up sample data...\n');

    // Create sample marketers
    const marketers = [
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'John@123456',
      },
      {
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: 'Jane@123456',
      },
      {
        name: 'Mike Johnson',
        email: 'mike@example.com',
        password: 'Mike@123456',
      },
    ];

    const marketerIds = [];

    // Create auth accounts and Firestore docs for marketers
    for (const marketer of marketers) {
      try {
        const userRecord = await auth.createUser({
          email: marketer.email,
          password: marketer.password,
          displayName: marketer.name,
        });

        await db.collection('users').doc(userRecord.uid).set({
          uid: userRecord.uid,
          name: marketer.name,
          email: marketer.email,
          role: 'marketer',
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        marketerIds.push(userRecord.uid);
        console.log(`✓ Created marketer: ${marketer.name}`);
      } catch (error) {
        console.log(`✗ Error creating marketer ${marketer.name}:`, error.message);
      }
    }

    // Create sample reports
    if (marketerIds.length > 0) {
      const reports = [
        {
          marketerId: marketerIds[0],
          marketerName: marketers[0].name,
          title: 'Weekly Progress Report',
          clientName: 'ABC Corporation',
          projectName: 'Website Redesign',
          workDescription:
            'Completed homepage design mockups and client feedback session. Started development on responsive layout.',
          tasksCompleted:
            '- Homepage design mockup\n- Client presentation\n- Responsive design planning',
          issues: 'Client requested additional brand guidelines',
          nextPlan:
            'Implement responsive design and schedule design review with stakeholders',
          reportDate: new Date(),
          status: 'submitted',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          marketerId: marketerIds[1],
          marketerName: marketers[1].name,
          title: 'Campaign Marketing Report',
          clientName: 'XYZ Startups',
          projectName: 'Q1 Marketing Campaign',
          workDescription:
            'Launched social media campaign across Facebook and Instagram. Initial engagement metrics are promising.',
          tasksCompleted:
            '- Social media content calendar\n- Ad copies and visuals\n- Campaign setup and launch',
          issues: 'Need approval for budget increase for ad spend',
          nextPlan: 'Monitor campaign performance and optimize ads based on metrics',
          reportDate: new Date(),
          status: 'submitted',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          marketerId: marketerIds[2],
          marketerName: marketers[2].name,
          title: 'Product Development Update',
          clientName: 'Tech Solutions Inc',
          projectName: 'Mobile App Development',
          workDescription:
            'Backend API endpoints completed. Started frontend integration testing.',
          tasksCompleted:
            '- REST API endpoints\n- Database schema optimization\n- Integration testing setup',
          issues: null,
          nextPlan:
            'Complete frontend integration and prepare for beta testing phase',
          reportDate: new Date(),
          status: 'submitted',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      for (const report of reports) {
        try {
          await db.collection('reports').add(report);
          console.log(`✓ Created report: ${report.title}`);
        } catch (error) {
          console.log(`✗ Error creating report ${report.title}:`, error.message);
        }
      }
    }

    console.log('\n✓ Sample data setup completed!');
    console.log('\nCreated:');
    console.log(`- ${marketers.length} marketers`);
    console.log(`- ${marketers.length} sample reports`);
    console.log('\nYou can now login with:');
    marketers.forEach((m) => {
      console.log(`  Email: ${m.email}, Password: ${m.password}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error setting up sample data:', error);
    process.exit(1);
  }
}

// Run if this is the main module
if (require.main === module) {
  setupSampleData();
}

module.exports = setupSampleData;
