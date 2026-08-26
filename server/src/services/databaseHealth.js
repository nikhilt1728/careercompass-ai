import mongoose from "mongoose";

const connectionStates = Object.freeze({
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
});

export function getDatabaseHealth(connection = mongoose.connection) {
  const readyState = connection.readyState;

  return {
    status: connectionStates[readyState] ?? "unknown",
    readyState,
  };
}
