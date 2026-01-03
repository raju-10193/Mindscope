# MindScope - AI-Assisted Depression Detection System

An innovative AI-powered mental health assessment platform that uses conversational AI to screen for depression through natural language interactions, mapped to clinically validated PHQ-9 scores with personalized lifestyle recommendations.

## 🚀 Features

### Core Features
- **Conversational Assessment**: Natural, AI-powered conversations instead of rigid questionnaires
- **PHQ-9 Mapping**: Advanced language processing maps free-text responses to clinical PHQ-9 scores
- **Personalized Recommendations**: AI-generated lifestyle suggestions based on assessment results
- **Secure Authentication**: JWT-based authentication with encrypted data storage
- **User Dashboard**: Track assessment history and progress over time
- **Chat Assistant**: Q&A system for mental health questions and lifestyle guidance

### Technical Features
- **Real-time Chat Interface**: Intuitive conversation flow with controlled progression
- **Crisis Detection**: Automatic identification of high-risk responses with immediate support resources
- **Responsive Design**: Modern, accessible UI built with Tailwind CSS
- **API Integration**: Gemini AI for natural language processing and recommendations
- **MongoDB Storage**: Secure, scalable data storage with proper indexing

## 🛠 Tech Stack

### Backend
- **Node.js + Express**: RESTful API server
- **MongoDB**: Document database with Mongoose ODM
- **JWT**: Secure authentication and authorization
- **Gemini AI**: Google's LLM for natural language processing
- **Axios**: HTTP client for external API calls
- **Express Validator**: Input validation and sanitization

### Frontend
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **React Hook Form**: Form handling and validation
- **Axios**: API communication
- **React Hot Toast**: User notifications

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB (local or MongoDB Atlas)
- Google Gemini API key
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd MindScope
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:
```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mindscope?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# Gemini AI Configuration
GEMINI_API_KEY=your-gemini-api-key-here
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file in the frontend directory:
```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5001/api

# Application Configuration
NEXT_PUBLIC_APP_NAME=MindScope
NEXT_PUBLIC_APP_DESCRIPTION=AI-Assisted Depression Detection and Lifestyle Recommendation System

# Feature Flags
NEXT_PUBLIC_ENABLE_SPEECH=true
NEXT_PUBLIC_ENABLE_MULTILINGUAL=false
```

Start the frontend development server:
```bash
npm run dev
```

### 4. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5001/api

## 📁 Project Structure

```
MindScope/
├── backend/
│   ├── models/           # MongoDB schemas
│   ├── routes/           # API route handlers
│   ├── middleware/       # Authentication & validation
│   ├── services/         # Business logic (Gemini AI)
│   ├── data/            # Question bank & static data
│   └── server.js        # Express server setup
├── frontend/
│   ├── app/             # Next.js App Router pages
│   ├── components/      # Reusable React components
│   ├── contexts/        # React context providers
│   ├── lib/             # Utility functions & API client
│   ├── types/           # TypeScript type definitions
│   └── globals.css      # Global styles
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh JWT token

### User Management
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `PUT /api/user/password` - Change password
- `GET /api/user/stats` - Get user statistics

### Assessment
- `POST /api/assessment/start` - Start new assessment
- `POST /api/assessment/:sessionId/respond` - Submit response
- `GET /api/assessment/:sessionId` - Get assessment details
- `GET /api/assessment/history` - Get assessment history
- `DELETE /api/assessment/:sessionId` - Cancel assessment

### Chat
- `POST /api/chat/message` - Send message to AI assistant
- `GET /api/chat/resources` - Get mental health resources
- `GET /api/chat/faq` - Get frequently asked questions
- `POST /api/chat/feedback` - Submit chat feedback

## 🧠 AI Integration

### Gemini AI Usage
The system uses Google's Gemini AI for:
- **Response Analysis**: Mapping free-text responses to PHQ-9 scores (0-3)
- **Recommendation Generation**: Creating personalized lifestyle suggestions
- **Chat Assistance**: Answering mental health questions

### PHQ-9 Mapping
Responses are analyzed and scored across 9 categories:
1. Interest/Pleasure
2. Mood
3. Sleep
4. Energy
5. Appetite
6. Self-worth
7. Concentration
8. Psychomotor
9. Suicidal ideation

## 🔒 Security & Privacy

- **Data Encryption**: All sensitive data is encrypted
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Comprehensive input sanitization
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Configured CORS for frontend-backend communication
- **Privacy First**: No raw personal data stored in logs

## 🚨 Crisis Support

The system includes automatic crisis detection:
- Identifies high-risk responses (suicidal ideation scores ≥ 2)
- Provides immediate crisis resources
- Stops assessment and redirects to support

### Crisis Resources
- National Suicide Prevention Lifeline: 988
- Crisis Text Line: Text HOME to 741741
- Emergency Services: 911

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
npm run build
npm start
```

## 📊 Assessment Flow

1. **Initial Questions**: 2 general questions about current state
2. **Dynamic PHQ-9**: Adaptive questioning based on responses
3. **AI Analysis**: Real-time mapping to clinical scores
4. **Crisis Check**: Automatic high-risk response detection
5. **Results & Recommendations**: Personalized insights and next steps

## 🎯 Key Features in Detail

### Conversational Interface
- Natural language input instead of multiple choice
- Contextual follow-up questions
- Real-time AI analysis and scoring
- Controlled conversation flow with definitive conclusions

### Personalized Recommendations
- Lifestyle changes (sleep, exercise, diet, social, mindfulness)
- Professional help guidance
- Follow-up scheduling
- Priority-based suggestions

### User Experience
- Responsive design for all devices
- Intuitive navigation
- Progress tracking
- Assessment history
- Chat assistance for questions

## 🚀 Deployment

### Backend Deployment (Render/Heroku)
1. Connect your repository
2. Set environment variables
3. Deploy with automatic builds

### Frontend Deployment (Vercel/Netlify)
1. Connect your repository
2. Set build command: `npm run build`
3. Set environment variables
4. Deploy

### Database (MongoDB Atlas)
1. Create cluster
2. Set up database user
3. Configure network access
4. Update connection string

## 📝 Environment Variables

### Backend (.env)
```env
PORT=5001
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
GEMINI_API_KEY=your-gemini-key
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent
FRONTEND_URL=https://your-frontend-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
NEXT_PUBLIC_APP_NAME=MindScope
NEXT_PUBLIC_APP_DESCRIPTION=AI-Assisted Depression Detection
NEXT_PUBLIC_ENABLE_SPEECH=true
NEXT_PUBLIC_ENABLE_MULTILINGUAL=false
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Medical Disclaimer

**Important**: This tool is for screening purposes only and does not provide medical diagnosis, treatment, or replace professional medical advice. Users experiencing mental health concerns should consult with qualified healthcare professionals.

## 🆘 Support

For technical support or questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

For mental health support:
- National Suicide Prevention Lifeline: 988
- Crisis Text Line: Text HOME to 741741
- Emergency Services: 911

---

**MindScope** - Empowering mental health through AI-assisted assessment and personalized care.
