# ChatFlow - Project Structure

```
chatflow-saas/
│
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # Authentication route group
│   │   ├── login/               # Login page
│   │   ├── register/            # Registration page
│   │   └── plans/               # Pricing plans page
│   │
│   ├── admin/                    # Admin panel
│   │   ├── page.tsx             # Admin dashboard
│   │   ├── users/               # User management
│   │   ├── subscriptions/       # Subscription management
│   │   ├── payment-failures/    # Payment failure tracking
│   │   ├── settings/            # Site settings
│   │   └── webhooks/            # Webhook management
│   │
│   ├── dashboard/                # User panel
│   │   ├── page.tsx             # Main dashboard
│   │   ├── chatbots/            # Chatbot management
│   │   │   ├── page.tsx         # Chatbot list
│   │   │   └── [id]/            # Chatbot detail/settings
│   │   │       └── page.tsx
│   │   ├── conversations/       # Conversation management
│   │   │   └── page.tsx
│   │   ├── leads/               # Lead management
│   │   │   └── page.tsx
│   │   ├── analytics/           # Analytics and reports
│   │   │   └── page.tsx
│   │   └── settings/            # User settings
│   │       └── page.tsx
│   │
│   ├── api/                      # API Routes
│   │   ├── auth/                # Authentication API
│   │   │   ├── login/
│   │   │   │   └── route.ts
│   │   │   └── register/
│   │   │       └── route.ts
│   │   │
│   │   ├── chatbots/            # Chatbot API
│   │   │   ├── route.ts         # GET (list), POST (create)
│   │   │   └── [id]/
│   │   │       ├── route.ts     # GET, PUT, DELETE
│   │   │       └── knowledge/
│   │   │           └── route.ts # Knowledge base management
│   │   │
│   │   ├── conversations/       # Conversation API
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       ├── messages/
│   │   │       │   └── route.ts
│   │   │       ├── analyze-lead/
│   │   │       │   └── route.ts
│   │   │       ├── heartbeat/
│   │   │       │   └── route.ts
│   │   │       └── widget/
│   │   │           └── route.ts
│   │   │
│   │   ├── ai/                  # AI API
│   │   │   └── chat/
│   │   │       └── route.ts
│   │   │
│   │   ├── stripe/             # Stripe API
│   │   │   ├── create-checkout/
│   │   │   │   └── route.ts
│   │   │   ├── cancel-subscription/
│   │   │   │   └── route.ts
│   │   │   ├── verify-session/
│   │   │   │   └── route.ts
│   │   │   └── webhook/
│   │   │       └── route.ts
│   │   │
│   │   ├── admin/               # Admin API
│   │   │   ├── users/
│   │   │   ├── subscriptions/
│   │   │   ├── settings/
│   │   │   ├── stats/
│   │   │   ├── payment-failures/
│   │   │   ├── webhooks/
│   │   │   └── check-expired-subscriptions/
│   │   │
│   │   ├── leads/               # Lead management API
│   │   │   ├── route.ts
│   │   │   ├── [id]/
│   │   │   ├── export/
│   │   │   └── stats/
│   │   │
│   │   ├── notifications/       # Notification API
│   │   │   ├── route.ts
│   │   │   └── unread-count/
│   │   │
│   │   ├── upload/              # File upload API
│   │   │   └── route.ts
│   │   │
│   │   ├── subscription-check/  # Subscription validation
│   │   │   └── route.ts
│   │   │
│   │   ├── user/                # User API
│   │   │   └── subscription/
│   │   │       ├── route.ts
│   │   │       └── update/
│   │   │
│   │   ├── analytics/           # Analytics API
│   │   │   └── route.ts
│   │   │
│   │   └── cron/                # Cron jobs
│   │       └── check-expired-subscriptions/
│   │
│   ├── widget-preview/          # Widget preview page
│   │   └── page.tsx
│   │
│   ├── globals.css              # Global CSS
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Home page (landing)
│
├── components/                   # React Components
│   ├── ui/                      # Radix UI components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── tabs.tsx
│   │   ├── badge.tsx
│   │   ├── alert.tsx
│   │   ├── select.tsx
│   │   ├── switch.tsx
│   │   └── dropdown-menu.tsx
│   │
│   ├── dashboard-layout.tsx     # Dashboard layout component
│   ├── admin-layout.tsx         # Admin layout component
│   ├── route-protection.tsx     # Route protection component
│   └── notification-dropdown.tsx # Notification dropdown
│
├── lib/                          # Helper functions
│   ├── auth.ts                  # JWT and bcrypt functions
│   ├── middleware.ts            # API middleware
│   ├── prisma.ts                # Prisma client
│   ├── socket.ts                # Socket.io types
│   ├── subscription.ts          # Subscription utilities
│   ├── utils.ts                 # General helpers
│   └── cors.ts                  # CORS configuration
│
├── prisma/                       # Prisma ORM
│   ├── schema.prisma            # Database schema
│   └── migrations/              # Database migrations
│
├── public/                       # Static files
│   ├── widget.js                # Chatbot widget script
│   └── uploads/                 # Uploaded files
│
├── scripts/                      # Utility scripts
│   └── create-admin.js          # Admin user creation script
│
├── server.js                     # Socket.io server
│
├── .env.example                  # Environment variables example
├── .gitignore                   # Git ignore
├── next.config.js               # Next.js config
├── package.json                 # NPM dependencies
├── postcss.config.js            # PostCSS config
├── tailwind.config.ts           # Tailwind config
├── tsconfig.json                # TypeScript config
│
├── README.md                     # Project overview
├── INSTALLATION.md              # Installation guide
├── FEATURES.md                  # Features list
├── DEPLOYMENT.md                # Deployment guide
├── ADMIN_SETUP.md               # Admin setup guide
├── API-KEYS-GUIDE.md            # API keys guide
├── TRAINING_GUIDE.md            # Chatbot training guide
└── PROJECT_STRUCTURE.md         # This file

```

## Folder and File Descriptions

### `/app` - Next.js App Directory

Uses Next.js 14's App Router structure. Each folder represents a route.

#### Route Groups
- `(auth)` - Authentication pages (for different layout)
- `/dashboard` - User panel pages
- `/admin` - Admin panel

#### API Routes
- `/api/auth/*` - Login, register
- `/api/chatbots/*` - Chatbot CRUD operations
- `/api/conversations/*` - Conversation and message management
- `/api/ai/*` - OpenAI integration
- `/api/stripe/*` - Payment operations
- `/api/admin/*` - Admin operations
- `/api/leads/*` - Lead management
- `/api/notifications/*` - Notification system

### `/components` - React Components

#### `/ui` - Radix UI Components
Reusable UI components built using Radix UI primitives.

- **button.tsx** - Button component (with variants)
- **card.tsx** - Card component
- **dialog.tsx** - Modal/Dialog
- **input.tsx** - Form input
- **label.tsx** - Form label
- **tabs.tsx** - Tab component
- **badge.tsx** - Badge component
- **alert.tsx** - Alert component
- **select.tsx** - Select dropdown
- **switch.tsx** - Toggle switch
- **dropdown-menu.tsx** - Dropdown menu

#### Layout Components
- **dashboard-layout.tsx** - Sidebar and header layout for dashboard
- **admin-layout.tsx** - Layout for admin panel
- **route-protection.tsx** - Component for protecting routes
- **notification-dropdown.tsx** - Notification dropdown component

### `/lib` - Helper Libraries

- **auth.ts** - JWT token and password management
- **middleware.ts** - API route middlewares
- **prisma.ts** - Prisma client singleton
- **socket.ts** - Socket.io type definitions
- **subscription.ts** - Subscription utility functions
- **utils.ts** - General helper functions (cn, formatDate)
- **cors.ts** - CORS configuration

### `/prisma` - Database

- **schema.prisma** - Database schema definitions
  - User model
  - Subscription model
  - Chatbot model
  - Conversation model
  - Message model
  - Lead model
  - Notification model
  - KnowledgeBase model
  - SiteSettings model

### `/public` - Static Files

- **widget.js** - Embeddable chatbot widget script
  - Vanilla JavaScript
  - IIFE pattern
  - Automatic initialization

### Root Level Files

#### Configuration
- **next.config.js** - Next.js settings
- **tailwind.config.ts** - Tailwind CSS theme
- **tsconfig.json** - TypeScript compiler settings
- **postcss.config.js** - PostCSS plugins

#### Server
- **server.js** - Socket.io WebSocket server
  - Real-time messaging
  - Room management
  - Event handling

#### Documentation
- **README.md** - Project introduction
- **INSTALLATION.md** - Installation instructions
- **FEATURES.md** - Feature list
- **DEPLOYMENT.md** - Deployment guide
- **ADMIN_SETUP.md** - Admin setup guide
- **API-KEYS-GUIDE.md** - API keys configuration guide
- **TRAINING_GUIDE.md** - Chatbot training guide
- **PROJECT_STRUCTURE.md** - This file

## Technology Stack

### Frontend
- **Next.js 14** - React framework
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible components
- **Lucide React** - Icons

### Backend
- **Next.js API Routes** - REST API
- **Prisma** - ORM
- **PostgreSQL** - Database
- **Socket.io** - WebSocket
- **JWT** - Authentication
- **bcrypt** - Password hashing

### External Services
- **OpenAI** - AI chatbot
- **Stripe** - Payment processing
- **Google Gemini** - Alternative AI (optional)

## Data Flow

### Authentication Flow
1. User login/register
2. Backend creates JWT token
3. Token saved to localStorage
4. Token sent in header with every API request
5. Middleware verifies token

### Chatbot Widget Flow
1. widget.js added to website
2. Script fetches chatbot config
3. Conversation created
4. User sends message
5. Saved to API
6. Response received from AI
7. Displayed in widget

### Real-time Chat Flow
1. User connects to Socket.io
2. Joins conversation room
3. Message emitted
4. Server broadcasts
5. All room members receive

## Security Layers

1. **Authentication**: JWT token
2. **Authorization**: Role-based (ADMIN/USER)
3. **Password**: bcrypt hash
4. **API**: Protected with middleware
5. **Database**: SQL injection protection with Prisma
6. **CORS**: Next.js CORS configuration

## Deployment Structure

### Recommended Stack
- **Frontend/Backend**: Vercel
- **Database**: Supabase or Railway
- **Socket.io**: Separate Heroku dyno or Railway
- **Stripe**: Production keys
- **OpenAI**: Production API key

## Scalability

### Database
- Connection pooling
- Indexes
- Query optimization

### API
- Rate limiting (can be added)
- Caching (can be added with Redis)
- CDN for static assets

### Real-time
- Socket.io horizontal scaling
- Redis adapter (for multiple servers)











