import mongoose from 'mongoose';

/**
 * Stores Node.js PROCESS-level health snapshots (not whole-machine/OS metrics).
 */
const serverMetricSchema = new mongoose.Schema(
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
    cpuPercent: {
      type: Number,
      required: true,
      min: 0,
    },
    memoryRssMb: {
      type: Number,
      required: true,
      min: 0,
    },
    heapUsedMb: {
      type: Number,
      required: true,
      min: 0,
    },
    heapTotalMb: {
      type: Number,
      required: true,
      min: 0,
    },
    uptimeSec: {
      type: Number,
      required: true,
      min: 0,
    },
    eventLoopDelayMs: {
      type: Number,
      default: null,
    },
    environment: {
      type: String,
      default: 'development',
      maxlength: 40,
    },
    version: {
      type: String,
      default: '',
      maxlength: 40,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { versionKey: false }
);

serverMetricSchema.index({ projectId: 1, timestamp: -1 });
serverMetricSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

const ServerMetric = mongoose.model('ServerMetric', serverMetricSchema);

export default ServerMetric;
