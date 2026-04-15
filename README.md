# 📚 QuizScan Pro

> A modern, real-time collaborative quiz platform empowering teachers to create engaging assessments and students to learn interactively.

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![React](https://img.shields.io/badge/React-18%2B-blue)
![Firebase](https://img.shields.io/badge/Firebase-Realtime%20DB-orange)

---

## ✨ Key Features

### 👨‍🏫 For Teachers
- 🎯 **Create Custom Quizzes** - Build quizzes with multiple question types
- 📊 **Real-time Monitoring** - Track student progress as they take quizzes
- 🤖 **AI-Powered Question Generation** - Auto-generate questions from documents using Gemini & Groq AI
- 📈 **Detailed Analytics** - View student performance with insights
- 💬 **AI Chat Support** - Built-in chatbot to assist students
- 📝 **Question Bank** - Manage and reuse questions across quizzes

### 👨‍🎓 For Students
- ✏️ **Take Quizzes** - Access quizzes with an easy-to-use interface
- ⚡ **Real-time Feedback** - Get instant results and explanations
- 📊 **View Results** - Track your quiz history and performance
- 🔔 **Notifications** - Stay updated on new quizzes and announcements
- 🎮 **Interactive UI** - Smooth, responsive, and engaging interface

### 🔄 Real-Time Collaboration
- 🔌 **WebSocket Integration** - Real-time updates using Socket.io
- 👥 **Live Participation** - See student responses as they submit
- 📡 **Instant Notifications** - Push notifications for important events

---

## 🏗️ Project Architecture

```
QuizScan Pro/
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── pages/           # Page components (auth, dashboard, etc.)
│   │   │   ├── auth/        # Login, Register, Forgot Password
│   │   │   ├── student/     # Student dashboards and quiz pages
│   │   │   └── teacher/     # Teacher dashboards and quiz creation
│   │   ├── context/         # React Context (Auth, Socket)
│   │   ├── firebase/        # Firebase configuration
│   │   └── App.jsx          # Main app component
│   └── package.json
│
├── backend/                 # Node.js + Express backend
│   ├── routes/              # API routes
│   │   ├── gemini.js        # Gemini AI integration
│   │   └── chat.js          # Chat routes
│   ├── services/            # Business logic
│   ├── socket/              # WebSocket handlers
│   ├── config/              # Configuration files
│   ├── uploads/             # Temporary file uploads
│   ├── server.js            # Express server entry point
│   └── package.json
│
├── firestore.rules          # Firebase security rules
├── DEPLOYMENT_GUIDE.md      # Deployment instructions
├── GITHUB_UPLOAD_GUIDE.md   # GitHub upload instructions
├── README.md                # This file
└── .gitignore               # Git ignore patterns
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ and npm
- **Git** for version control
- **Firebase** account (free tier available)
- **Google Generative AI** API key (free tier available) or **Groq** API key

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/your-username/quizscan-pro.git
cd quizscan-pro
```

### 2️⃣ Backend Setup

```bash
cd backend
npm install
```

Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
# Edit .env with your actual API keys
```

Start backend:
```bash
npm run dev  # Development with auto-reload
# or
npm start   # Production
```

Backend runs on `http://localhost:5000`

### 3️⃣ Frontend Setup

```bash
cd frontend
npm install
```

Create `.env.local` file (copy from `.env.example`):
```bash
cp .env.example .env.local
# Edit .env.local with your actual Firebase config
```

Start frontend:
```bash
npm run dev
```

Frontend runs on `http://localhost:5173`

### 4️⃣ Access the Application
- Open browser and go to `http://localhost:5173`
- Sign up as a Teacher or Student
- Start creating or taking quizzes!

---

## 📦 Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React** | UI framework |
| **Vite** | Build tool & dev server |
| **TypeScript** | Type safety |
| **Firebase** | Authentication & Database |
| **Socket.io Client** | Real-time communication |
| **React Router** | Routing |
| **React Hot Toast** | Notifications |

### Backend
| Technology | Purpose |
|-----------|---------|
| **Node.js** | Runtime |
| **Express** | Web framework |
| **Socket.io** | WebSocket server |
| **Firebase Admin** | Backend integration |
| **Google Generative AI** | Question generation |
| **Groq SDK** | Alternative AI integration |
| **Multer** | File uploads |
| **pdf-parse** | PDF document parsing |

### Database & Auth
| Service | Purpose |
|---------|---------|
| **Firebase** | Real-time database, authentication, storage |
| **Firestore** | Document-based NoSQL database |

### AI Services
- **Google Generative AI (Gemini)** - Question generation & chat
- **Groq** - Alternative AI inference

---

## 🔐 Security & Privacy

### 🛡️ Environment Variables
- **Never commit `.env` files** - They contain sensitive information
- Use `.env.example` as a template (safe to commit)
- Each developer creates their own `.env` file locally

### 🔑 API Keys Protection
```bash
# ✅ GOOD - Use environment variables
const apiKey = process.env.GEMINI_API_KEY;

# ❌ BAD - Hardcoded keys
const apiKey = "sk-proj-xxxxx";  // NEVER DO THIS!
```

### 🔒 Firebase Security Rules
Security rules are implemented in `firestore.rules`:
- Users can only access their own data
- Teachers can only edit their own quizzes
- Students have appropriate read/write permissions
- See `firestore.rules` for detailed implementation

### 📝 .gitignore Protection
The `.gitignore` file prevents accidental commits of:
- `.env` files
- `node_modules/` directories
- Uploaded files in `uploads/`
- IDE configuration files
- OS-specific files

**Verify your `.gitignore` before pushing to GitHub:**
```bash
git status  # Should NOT show .env files
```

### ⚠️ Before Going Public
- [ ] All `.env` files are locally-only (not in repository)
- [ ] All `.env.example` files are present with placeholders
- [ ] API keys are never hardcoded in source files
- [ ] Firebase rules are properly configured
- [ ] Build outputs and dependencies are ignored
- [ ] No sensitive data in comments or commit messages

---

## 📚 Project Documentation

### Main Guides
- **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - Deploy to Render & Vercel
- **[GITHUB_UPLOAD_GUIDE.md](./GITHUB_UPLOAD_GUIDE.md)** - Upload to GitHub securely

---

## 🤝 Contributing

We welcome contributions! Here's how to help:

### 1. Fork the Repository
```bash
# Click "Fork" on GitHub
git clone https://github.com/YOUR-USERNAME/quizscan-pro.git
```

### 2. Create a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### 3. Make Your Changes
- Write clean, readable code
- Add comments for complex logic
- Test your changes locally

### 4. Commit and Push
```bash
git add .
git commit -m "Add: brief description of changes"
git push origin feature/your-feature-name
```

### 5. Create a Pull Request
- Go to GitHub and create a PR
- Describe your changes clearly
- Link any related issues

---

## 🐛 Bug Reports & Features

### Report a Bug
1. Go to [Issues](https://github.com/your-username/quizscan-pro/issues)
2. Click "New Issue"
3. Provide:
   - Clear description of the bug
   - Steps to reproduce
   - Expected vs actual behavior
   - Your environment (OS, browser, Node version)

### Request a Feature
1. Go to [Discussions](https://github.com/your-username/quizscan-pro/discussions)
2. Describe the feature and why it would be useful
3. We'll discuss and plan together

---

## 📄 License

This project is licensed under the **MIT License** - see [LICENSE](./LICENSE) file for details.

MIT License allows:
- ✅ Commercial use
- ✅ Modification
- ✅ Distribution
- ✅ Private use

The only requirement is including the original license and copyright notice.

---

## 🙏 Acknowledgments

- **Google Generative AI** - For Gemini integration
- **Groq** - For fast AI inference
- **Firebase** - For backend infrastructure
- **React & Vite Communities** - For excellent tools
- **All Contributors** - Thank you for making this better!

---

## 🌟 Show Your Support

If QuizScan Pro helped you, please:
- ⭐ Star this repository
- 🔀 Fork and contribute
- 📣 Share with others
- 💬 Give feedback

---

**Happy Learning! 🚀📚**

For questions or suggestions, open an issue or check our [discussions](https://github.com/your-username/quizscan-pro/discussions).