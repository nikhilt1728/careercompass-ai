import mongoose from "mongoose";

const workerHeartbeatSchema = new mongoose.Schema(
  {
    name: { type: String, unique: true, required: true },
    processId: { type: Number, required: true },
    queue: { type: String, required: true },
    lastSeenAt: { type: Date, required: true, index: true },
  },
  { timestamps: true, versionKey: false },
);

export const WorkerHeartbeat =
  mongoose.models.WorkerHeartbeat ?? mongoose.model("WorkerHeartbeat", workerHeartbeatSchema);
