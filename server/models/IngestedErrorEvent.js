import mongoose from 'mongoose';

/**
 * Lightweight receipt collection used for atomic, persistent deduplication
 * of error events across concurrent ingestion calls and non-consecutive retries.
 *
 * The unique compound index { projectId, dedupKey } guarantees that only one
 * request/retry can increment ErrorLog.occurrences for the same error event.
 */
const ingestedErrorEventSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    dedupKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

ingestedErrorEventSchema.index({ projectId: 1, dedupKey: 1 }, { unique: true });
// TTL index: align receipt retention with RequestEvent (7 days)
ingestedErrorEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

const IngestedErrorEvent = mongoose.model('IngestedErrorEvent', ingestedErrorEventSchema);

export default IngestedErrorEvent;
