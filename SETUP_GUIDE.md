# ReportHub - Report Management System

A professional, production-ready report management system built with Next.js 15, Firebase, and Tailwind CSS. Features dual-dashboard system for admins and marketers with complete CRUD operations, authentication, and role-based access control.

## 🎯 Features

### Admin Features
- ✅ Create and manage marketer accounts
- ✅ View all marketers with status
- ✅ Enable/disable marketer accounts
- ✅ View all reports with advanced filtering
- ✅ Filter reports by date, marketer, and status
- ✅ Dashboard with key statistics
- ✅ Real-time marketer and report count

### Marketer Features
- ✅ Secure login
- ✅ Submit daily reports with detailed form
- ✅ Edit own reports
- ✅ View report history with filtering
- ✅ Personal dashboard with statistics
- ✅ File attachment support

### Technical Features
- 🔐 Firebase Authentication with role-based access
- 📊 Firestore real-time database
- 📁 Firebase Storage for attachments
- 📱 Fully responsive design (desktop, tablet, mobile)
- 🎨 Modern UI with Tailwind CSS
- 📝 TypeScript for type safety
- 🛡️ Protected routes with permission checks
- 📈 Advanced filtering and sorting
- 🚀 Production-ready code structure

## 📋 Tech Stack

- **Frontend**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS v4
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Language**: TypeScript
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Dev Tools**: ESLint

## 🚀 Getting Started

### Prerequisites
- Node.js 18.x or higher
- npm or yarn
- Firebase account (free tier works)
- VS Code (recommended)

### 1. Clone and Install

```bash
git clone <repository-url>
cd reporthub
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (or use existing one)
3. Enable Authentication:
   - Go to Authentication > Sign-in method
   - Enable Email/Password
4. Create Firestore Database:
   - Start in test mode
   - Create collections: `users`, `reports`
5. Set up Storage:
   - Create a bucket for attachments
6. Get your Firebase credentials from Project Settings

### 3. Configure Environment Variables

```bash
# Copy the example file
cp .env.local.example .env.local

# Edit .env.local and add your Firebase credentials
NEXT_PUBLIC_FIREBASE_API_KEY=your_value
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_value
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_value
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_value
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_value
NEXT_PUBLIC_FIREBASE_APP_ID=your_value
```

### 4. Create Firestore Collections

In Firebase Console, create these collections:

#### `users` Collection
```
{
  uid: string (Document ID)
  name: string
  email: string
  role: "admin" | "marketer"
  status: "active" | "inactive"
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### `reports` Collection
```
{
  id: string (Document ID)
  marketerId: string
  marketerName: string
  title: string
  clientName: string
  projectName: string
  workDescription: string
  tasksCompleted: string
  issues: string
  nextPlan: string
  reportDate: date
  attachmentUrl: string (optional)
  attachmentName: string (optional)
  status: "draft" | "submitted" | "reviewed"
  createdAt: timestamp
  updatedAt: timestamp
}
```

### 5. Create Demo Accounts

In Firebase Console > Authentication, create these accounts:

**Admin Account:**
- Email: `admin@example.com`
- Password: `Admin@123`

**Marketer Account:**
- Email: `marketer@example.com`
- Password: `Marketer@123`

Then manually create corresponding documents in the `users` collection:

```javascript
// Admin Document
{
  uid: "admin_uid_from_auth",
  name: "Admin User",
  email: "admin@example.com",
  role: "admin",
  status: "active",
  createdAt: new Date(),
  updatedAt: new Date()
}

// Marketer Document
{
  uid: "marketer_uid_from_auth",
  name: "Marketer User",
  email: "marketer@example.com",
  role: "marketer",
  status: "active",
  createdAt: new Date(),
  updatedAt: new Date()
}
```

### 6. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

### 7. Login

Use the demo credentials:
- Admin: `admin@example.com` / `Admin@123`
- Marketer: `marketer@example.com` / `Marketer@123`

## 📁 Project Structure

```
src/
├── app/
│   ├── login/                 # Login page
│   ├── admin/                 # Admin dashboard & pages
│   │   ├── page.tsx          # Admin dashboard
│   │   ├── marketers/        # Manage marketers
│   │   ├── reports/          # View all reports
│   │   └── layout.tsx        # Admin layout
│   ├── marketer/             # Marketer dashboard
│   │   ├── page.tsx          # Marketer dashboard
│   │   ├── reports/          # My reports
│   │   └── layout.tsx        # Marketer layout
│   ├── reports/              # Report management
│   │   ├── create/           # Create new report
│   │   ├── [id]/             # View report
│   │   ├── [id]/edit/        # Edit report
│   │   └── layout.tsx        # Reports layout
│   ├── layout.tsx            # Root layout with auth provider
│   └── page.tsx              # Root page (redirects)
│
├── components/               # Reusable components
│   ├── Navbar.tsx           # Top navigation
│   ├── Sidebar.tsx          # Side navigation
│   ├── DashboardCard.tsx    # Stats card
│   ├── DataTable.tsx        # Reusable table
│   ├── DateFilter.tsx       # Date range filter
│   ├── ReportForm.tsx       # Report submission form
│   └── index.ts             # Component exports
│
├── lib/                      # Core libraries
│   ├── firebase.ts          # Firebase initialization
│   ├── auth.ts              # Authentication functions
│   ├── firestore.ts         # Database operations
│   └── storage.ts           # File storage operations
│
├── hooks/                    # Custom React hooks
│   ├── useAuth.ts           # Auth context & hook
│   └── useProtectedRoute.ts # Route protection hook
│
├── types/                    # TypeScript types
│   └── index.ts             # All type definitions
│
├── utils/                    # Utility functions
│   └── helpers.ts           # Helper functions
│
└── styles/
    └── globals.css          # Global styles
```

## 🔐 Authentication Flow

1. User visits `/login`
2. Enters email and password
3. Firebase authenticates user
4. User document fetched from Firestore
5. User redirected to dashboard based on role:
   - Admin → `/admin`
   - Marketer → `/marketer`

## 📊 Report Workflow

### Marketer Creating Report
1. Navigate to "Submit Report" or `/reports/create`
2. Fill in all required fields
3. Optionally upload attachment
4. Submit report (saved as "submitted" status)

### Marketer Editing Report
1. Go to "My Reports" or `/marketer/reports`
2. Click edit on any report
3. Update information
4. Save changes

### Admin Viewing Reports
1. Navigate to "Reports" or `/admin/reports`
2. Filter by:
   - Marketer name
   - Report status
   - Date range
3. Click "View" to see full report details

## 🎨 Customization

### Styling
- All components use Tailwind CSS
- Colors can be customized in component files
- Global styles in `src/app/globals.css`

### Database Schema
- Modify types in `src/types/index.ts`
- Update Firestore functions in `src/lib/firestore.ts`

### Components
- Create new components in `src/components/`
- Export from `src/components/index.ts`

## 🐛 Troubleshooting

### "Firebase API Key not found"
- Ensure `.env.local` file exists with all Firebase credentials
- Restart development server

### "Permission denied" error in Firebase
- Check Firestore security rules
- Start with test mode for development
- Update rules for production

### Reports not loading
- Verify Firestore collections are created
- Check browser console for error messages
- Ensure user is authenticated

### File upload fails
- Check Firebase Storage bucket exists
- Verify storage rules allow uploads
- Check file size is under 10MB

## 📈 Performance Optimization

- ✅ Code splitting with Next.js App Router
- ✅ Image optimization (if using images)
- ✅ Lazy loading components
- ✅ Firestore query optimization
- ✅ Caching strategies

## 🔒 Security Considerations

- ✅ Environment variables for sensitive data
- ✅ Protected routes with role checks
- ✅ Client-side and server-side validation
- ✅ Firebase authentication rules
- ✅ Firestore security rules (configure as needed)

### Firestore Security Rules (Development)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth.uid == uid || request.auth.token.role == 'admin';
      allow write: if request.auth.uid == uid || request.auth.token.role == 'admin';
    }
    match /reports/{document=**} {
      allow read: if request.auth.uid != null;
      allow write: if request.auth.token.role == 'admin' || request.auth.uid == resource.data.marketerId;
    }
  }
}
```

## 📝 Development Tips

1. **Use React DevTools**: Debug component state and props
2. **Check Firestore**: Monitor real-time data changes
3. **Browser Console**: Look for error messages
4. **TypeScript**: Leverage type safety
5. **Tailwind UI**: Use existing component patterns

## 🚢 Deployment

### Vercel (Recommended for Next.js)
1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel settings
4. Deploy automatically

### Firebase Hosting
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Initialize: `firebase init`
3. Build: `npm run build`
4. Deploy: `firebase deploy`

## 📚 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)

## 📄 License

This project is provided as-is for educational and commercial use.

## 🤝 Support

For issues or questions:
1. Check the troubleshooting section
2. Review Firebase console for errors
3. Check browser console for client errors
4. Review Firestore security rules

## 🎉 Acknowledgments

Built with:
- Next.js 15
- Firebase
- Tailwind CSS
- TypeScript
- Lucide React Icons

---

**Happy Coding! 🚀**
