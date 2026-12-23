import mongoose from 'mongoose';

const alertRuleSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Alert name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'error_rate',
        'avg_latency',
        'p95_latency',
        'memory_mb',
        'missing_heartbeat',
      ],
    },
    threshold: {
      type: Number,
      required: true,
      min: 0,
    },
    windowMinutes: {
      type: Number,
      default: 5,
      min: 1,
      max: 60,
    },
    minSamples: {
      type: Number,
      default: 5,
      min: 1,
      max: 1000,
    },
    cooldownMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 1440,
    },
    enabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastTriggeredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

alertRuleSchema.index({ projectId: 1, createdAt: -1 });

const AlertRule = mongoose.model('AlertRule', alertRuleSchema);

export default AlertRule;
