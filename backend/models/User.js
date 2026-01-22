const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    required: [true, 'Gender is required']
  },
  phoneNumber: {
    type: String,
    trim: true,
    match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number']
  },
  emergencyContact: {
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Emergency contact name cannot exceed 100 characters']
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number']
    },
    relationship: {
      type: String,
      trim: true,
      maxlength: [50, 'Relationship cannot exceed 50 characters']
    }
  },
  profileCompleted: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastAssessmentDate: {
    type: Date
  },
  totalAssessments: {
    type: Number,
    default: 0
  },
  // Notification preferences for push notifications
  notificationPreferences: {
    enabled: {
      type: Boolean,
      default: false
    },
    checkInTime: {
      type: String,
      default: '09:00',
      match: [/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time (HH:MM)']
    },
    mealReminders: {
      type: Boolean,
      default: true
    },
    mealTimes: {
      breakfast: { type: String, default: '08:00' },
      lunch: { type: String, default: '12:00' },
      dinner: { type: String, default: '18:00' }
    },
    sleepReminders: {
      type: Boolean,
      default: true
    },
    bedtime: {
      type: String,
      default: '22:00'
    },
    encouragements: {
      type: Boolean,
      default: true
    },
    hydrationReminders: {
      type: Boolean,
      default: false
    },
    // Web Push subscription object
    webPushSubscription: {
      endpoint: String,
      expirationTime: Number,
      keys: {
        p256dh: String,
        auth: String
      }
    },
    // FCM tokens for mobile push (array for multiple devices)
    fcmTokens: [{
      type: String
    }]
  },
  // Google Calendar OAuth tokens
  calendarTokens: {
    access_token: String,
    refresh_token: String,
    expiry_date: Number,
    token_type: String,
    scope: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Add indexes for better performance (avoid duplicates; unique creates index for email)
userSchema.index({ isActive: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastAssessmentDate: -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age
userSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  try {
    // Hash password with cost of 12
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// Static method to clean up test data
userSchema.statics.cleanupTestData = async function() {
  if (process.env.NODE_ENV === 'test') {
    await this.deleteMany({});
  }
};

// Static method to create test user
userSchema.statics.createTestUser = async function(userData = {}) {
  const defaultUser = {
    email: `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}@example.com`,
    password: 'TestPassword123',
    firstName: 'Test',
    lastName: 'User',
    dateOfBirth: new Date('1990-01-01'),
    gender: 'other',
    isActive: true,
    ...userData
  };

  const user = new this(defaultUser);
  await user.save();
  return user;
};

module.exports = mongoose.model('User', userSchema);
