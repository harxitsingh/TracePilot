import mongoose from 'mongoose';

const errorLogSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    // Deterministic SHA-256 fingerprint for grouping similar errors
    fingerprint: {
      type: String,
      required: true,
      trim: true,
    },
    errorType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'Error',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    // Optional sanitized stack trace (stored only when explicitly enabled in SDK)
    stackTrace: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    method: {
      type: String,
      default: 'GET',
      uppercase: true,
    },
    endpoint: {
      type: String,
      default: '/',
      trim: true,
      maxlength: 200,
    },
    statusCode: {
      type: Number,
      default: 500,
    },
    lastRequestId: {
      type: String,
      default: '',
    },
    occurrences: {
      type: Number,
      default: 1,
      min: 1,
    },
    firstSeen: {
      type: Date,
      default: Date.now,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['unresolved', 'resolved'],
      default: 'unresolved',
      index: true,
    },
  },
  { versionKey: false }
);

errorLogSchema.index({ projectId: 1, fingerprint: 1 }, { unique: true });
errorLogSchema.index({ projectId: 1, status: 1, lastSeen: -1 });
// TTL index: expire untouched errors after 30 days
errorLogSchema.index({ lastSeen: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

const ErrorLog = mongoose.model('ErrorLog', errorLogSchema);

export default ErrorLog;
