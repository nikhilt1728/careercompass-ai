import { sendSuccess } from "../utils/response.js";

function disposition(name) {
  return `attachment; filename="${name.replace(/["\\\r\n]/g, "_")}"`;
}

export function createPortfolioController({ portfolios }) {
  return {
    editor: async (req, res) => sendSuccess(res, {
      data: await portfolios.editor(req.user.id), message: "Portfolio editor loaded.", requestId: req.id,
    }),
    update: async (req, res) => sendSuccess(res, {
      data: { portfolio: await portfolios.update(req.user.id, req.validatedBody) },
      message: "Private portfolio draft saved.", requestId: req.id,
    }),
    publish: async (req, res) => sendSuccess(res, {
      data: { portfolio: await portfolios.setPublished(req.user.id, true) },
      message: "Portfolio published with the current explicit selections.", requestId: req.id,
    }),
    unpublish: async (req, res) => sendSuccess(res, {
      data: { portfolio: await portfolios.setPublished(req.user.id, false) },
      message: "Portfolio unpublished.", requestId: req.id,
    }),
    publicView: async (req, res) => sendSuccess(res, {
      data: { portfolio: await portfolios.publicView(req.params.slug) },
      message: "Public portfolio loaded.", requestId: req.id,
    }),
    publicResume: async (req, res) => {
      const result = await portfolios.publicResume(req.params.slug);
      res.set("Content-Type", result.resume.mimeType);
      res.set("Content-Disposition", disposition(result.resume.originalName));
      res.set("Cache-Control", "no-store");
      res.send(result.buffer);
    },
  };
}
