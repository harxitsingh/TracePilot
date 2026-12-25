import mongoose from 'mongoose';

const alertHistorySchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    ruleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AlertRule',
      required: true,
      index: true,
    },
    ruleName: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    observedValue: {
      type: Number,
      required: true,
    },
    threshold: {
      type: Number,
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 300,
    },
    read: {
      type: Boolean,
      default: false,
    },
    triggeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

alertHistorySchema.index({ projectId: 1, triggeredAt: -1 });
alertHistorySchema.index({ triggeredAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

const AlertHistory = mongoose.model('AlertHistory', alertHistorySchema);

export default AlertHistory;
