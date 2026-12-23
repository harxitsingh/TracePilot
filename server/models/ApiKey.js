import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema(
  {
    // Reference to the Project this key belongs to
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'API key name is required'],
      trim: true,
      minlength: [2, 'API key name must be at least 2 characters'],
      maxlength: [60, 'API key name cannot exceed 60 characters'],
    },
    // SHA-256 hash of the complete raw API key (never store plaintext!)
    keyHash: {
      type: String,
      required: [true, 'Key hash is required'],
      unique: true,
      select: false, // Never include keyHash in normal queries
    },
    // Short recognizable prefix (e.g. "tp_live_a1b2c3d4") for masked display
    keyPrefix: {
      type: String,
      required: [true, 'Key prefix is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'revoked'],
        message: 'Status must be active or revoked',
      },
      default: 'active',
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Fast listing of keys inside a project
apiKeySchema.index({ projectId: 1, createdAt: -1 });

// Safe response object for the frontend — never exposes keyHash or raw key
apiKeySchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    projectId: this.projectId,
    name: this.name,
    keyPrefix: this.keyPrefix,
    maskedKey: `${this.keyPrefix}••••••••••••••••`,
    status: this.status,
    createdAt: this.createdAt,
    revokedAt: this.revokedAt,
  };
};

const ApiKey = mongoose.model('ApiKey', apiKeySchema);

export default ApiKey;
