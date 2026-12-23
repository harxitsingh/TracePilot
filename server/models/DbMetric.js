import mongoose from 'mongoose';

/**
 * Stores MongoDB/Mongoose operation metadata ONLY.
 * Never stores actual documents, query filter values, or connection strings.
 */
const dbMetricSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    modelName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    operation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    durationMs: {
      type: Number,
      required: true,
      min: 0,
    },
    success: {
      type: Boolean,
      required: true,
      default: true,
    },
    requestId: {
      type: String,
      default: '',
      maxlength: 80,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { versionKey: false }
);

dbMetricSchema.index({ projectId: 1, timestamp: -1 });
dbMetricSchema.index({ projectId: 1, modelName: 1, timestamp: -1 });
dbMetricSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

const DbMetric = mongoose.model('DbMetric', dbMetricSchema);

export default DbMetric;
