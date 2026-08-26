import { sendSuccess } from "../utils/response.js";

export function createProfileController({ profiles }) {
  return {
    get: async (req, res) =>
      sendSuccess(res, {
        data: { profile: await profiles.get(req.user.id) },
        message: "Profile loaded.",
        requestId: req.id,
      }),

    update: async (req, res) =>
      sendSuccess(res, {
        data: {
          profile: await profiles.update(req.user.id, req.validatedBody),
        },
        message: "Profile saved.",
        requestId: req.id,
      }),
  };
}
