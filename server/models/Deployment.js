import mongoose from 'mongoose';

const deploymentSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      maxlength: 40,
    },
    deployedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    commitHash: {
      type: String,
      trim: true,
      default: '',
      maxlength: 64,
    },
    windowMinutes: {
      type: Number,
      default: 60,
      min: 5,
      max: 1440,
    },
  },
  { timestamps: true }
);

deploymentSchema.index({ projectId: 1, deployedAt: -1 });

const Deployment = mongoose.model('Deployment', deploymentSchema);

export default Deployment;
