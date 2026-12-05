
# SPL LEADX
### Earn. Connect. Grow.

SPL LEADX is a modern, mobile-first partner marketplace designed to connect users with earning opportunities through verified campaigns, lead submissions, referrals, and rewards.

---

## 🚀 Project Overview

SPL LEADX helps registered partners discover campaigns, submit customer leads, track their progress, and earn rewards after successful verification.

The platform includes a dedicated administration system to manage campaigns, partners, leads, withdrawals, notifications, and support operations.

## ✨ Main Features

### 👤 Partner Application

- Secure registration and login
- Email OTP verification
- Forgot password and password reset
- User profile management
- Explore live campaigns
- Campaign details and eligibility
- Customer lead submission
- Lead status tracking
- Referral system
- Wallet and earnings
- Withdrawal requests
- Help and support
- Notifications

### 💼 Campaign Marketplace

- Live campaign listings
- Featured campaigns
- Top offers
- New campaign badges
- Campaign categories
- Reward information
- Eligibility requirements
- Terms and conditions
- Official partner links
- Customer lead submission

### 🛡️ Admin Dashboard

- Admin authentication
- Dashboard overview
- Campaign management
- Partner management
- Lead management
- Lead approval and rejection
- Wallet and earnings management
- Withdrawal management
- Support center
- Notifications
- Analytics
- Activity logs
- Admin settings

### 💰 Wallet & Rewards

- Wallet balance
- Earnings history
- Approved lead rewards
- Withdrawal requests
- UPI withdrawal
- Bank withdrawal
- Withdrawal status tracking

### 🤝 Referral System

- Unique referral codes
- Referral tracking
- Referral eligibility
- Referral reward management
- Admin verification

---

## 🎨 Design Philosophy

SPL LEADX is designed with a premium, modern interface.

- Mobile-first responsive design
- Dark premium interface
- Gold and yellow accent colors
- Modern cards and layouts
- Smooth transitions and animations
- Simple navigation
- User-friendly experience

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application |
| Vite | Development and build |
| Tailwind CSS | UI styling |
| Lucide React | Icons |
| Supabase | Authentication and database |
| PostgreSQL | Data storage |
| GitHub | Source code management |
| Vercel | Deployment |

---

## 📁 Project Structure

```text
SPL-LEADX/
│
├── public/
│   ├── manifest.webmanifest
│   └── assets/
│
├── src/
│   ├── components/
│   ├── context/
│   │   └── AuthContext.jsx
│   │
│   ├── lib/
│   │   └── supabase.js
│   │
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── TasksPage.jsx
│   │   ├── WalletPage.jsx
│   │   ├── ProfilePage.jsx
│   │   ├── ReferralsPage.jsx
│   │   │
│   │   └── admin/
│   │       ├── CampaignsPage.jsx
│   │       ├── LeadManagementPage.jsx
│   │       └── ...
│   │
│   ├── App.jsx
│   └── main.jsx
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

*The structure above is an overview; actual folders and filenames may vary as development progresses.*

---

## ⚙️ Installation

### 1. Clone Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Never expose Supabase service-role keys or private secrets in frontend code.

### 4. Start Development Server

```bash
npm run dev
```

### 5. Production Build

```bash
npm run build
```

---

## 🔐 Security

SPL LEADX is intended to use:

- Supabase Authentication
- Database Row Level Security (RLS)
- Role-based admin access
- Secure lead ownership
- Protected administrative operations
- Server-side validation for financial operations
- Idempotent reward processing

Passwords, OTPs, private API keys, and service-role keys must never be stored in public source code.

---

## 📱 Deployment

The application is designed for:

- Responsive mobile web
- Desktop web
- Installable Progressive Web App (PWA)
- Future Android APK/AAB packaging

Deployment can be configured through Vercel and GitHub.

---

## 🗺️ Development Roadmap

- [x] Initial React application
- [x] Supabase client setup
- [x] Authentication context
- [x] Campaign marketplace
- [x] Campaign administration
- [x] Lead submission interface
- [x] Admin lead management interface
- [ ] Complete lead submission testing
- [ ] My Leads database integration
- [ ] Secure wallet ledger
- [ ] Reward credit automation
- [ ] Withdrawal processing
- [ ] Referral backend
- [ ] Support chat
- [ ] Notification system
- [ ] Complete analytics
- [ ] Security and RLS audit
- [ ] PWA final testing
- [ ] Android APK/AAB preparation
- [ ] Production launch

---

## ⚠️ Important Notice

SPL LEADX is a partner campaign and lead management platform.

Campaign rewards are subject to eligibility, partner verification, and applicable terms and conditions.

A submitted lead does not automatically guarantee approval or payment.

Financial transactions and reward credits must be verified before production launch.

---

## 📩 Support

**Platform:** SPL LEADX  
**Tagline:** Earn. Connect. Grow.

---

© SPL LEADX. All Rights Reserved.

