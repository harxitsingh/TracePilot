import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    // Reference to the authenticated User who owns this project
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [80, 'Project name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    environment: {
      type: String,
      enum: {
        values: ['development', 'staging', 'production'],
        message: 'Environment must be development, staging, or production',
      },
      default: 'development',
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

// Fast lookup for listing a user's projects newest first
projectSchema.index({ ownerId: 1, createdAt: -1 });

// Clean API response helper
projectSchema.methods.toSafeObject = function toSafeObject(activeKeyCount) {
  const result = {
    id: this._id,
    ownerId: this.ownerId,
    name: this.name,
    description: this.description,
    environment: this.environment,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };

  if (typeof activeKeyCount === 'number') {
    result.activeKeyCount = activeKeyCount;
  }

  return result;
};

const Project = mongoose.model('Project', projectSchema);

export default Project;
