import { ApiError } from "../utils/ApiError.js";

export function requireRoles(...allowedRoles) {
  return function roleAuthorization(req, res, next) {
    if (!req.user?.roles?.some((role) => allowedRoles.includes(role))) {
      next(new ApiError(403, "FORBIDDEN", "You do not have access to this resource."));
      return;
    }

    next();
  };
}

export function requireOwnership({ loadResource, ownerField = "owner" }) {
  return async function ownershipAuthorization(req, res, next) {
    try {
      const resource = await loadResource(req);

      if (!resource) {
        throw new ApiError(404, "NOT_FOUND", "The requested resource was not found.");
      }

      const ownerId = resource[ownerField]?.toString();
      const administrator = req.user?.roles?.includes("admin");

      if (!administrator && ownerId !== req.user?.id) {
        throw new ApiError(403, "FORBIDDEN", "You do not own this resource.");
      }

      req.resource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
}
