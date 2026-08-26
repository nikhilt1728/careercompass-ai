import { UserProfile } from "../models/UserProfile.js";

const completionChecks = [
  ["fullName", (profile) => Boolean(profile.fullName)],
  ["headline", (profile) => Boolean(profile.headline)],
  ["bio", (profile) => Boolean(profile.bio)],
  ["location", (profile) => Boolean(profile.location)],
  ["education", (profile) => profile.education.length > 0],
  ["links.github", (profile) => Boolean(profile.links.github)],
  ["preferences.targetRoles", (profile) => profile.preferences.targetRoles.length > 0],
  ["preferences.workModes", (profile) => profile.preferences.workModes.length > 0],
];

export function calculateProfileCompletion(profile) {
  const missingFields = completionChecks
    .filter(([, complete]) => !complete(profile))
    .map(([field]) => field);
  const completed = completionChecks.length - missingFields.length;

  return {
    percentage: Math.round((completed / completionChecks.length) * 100),
    missingFields,
    calculatedAt: new Date(),
  };
}

async function getOrCreate(userId) {
  let profile = await UserProfile.findOne({ user: userId });

  if (!profile) {
    profile = await UserProfile.create({ user: userId });
  }

  return profile;
}

export const profileService = {
  async get(userId) {
    const profile = await getOrCreate(userId);
    const nextCompletion = calculateProfileCompletion(profile);

    if (
      profile.completion.percentage !== nextCompletion.percentage ||
      profile.completion.missingFields.join("|") !== nextCompletion.missingFields.join("|")
    ) {
      profile.completion = nextCompletion;
      await profile.save();
    }

    return profile.toObject();
  },

  async update(userId, changes) {
    const profile = await getOrCreate(userId);

    for (const field of ["fullName", "headline", "bio", "location", "phone"]) {
      if (changes[field] !== undefined) {
        profile[field] = changes[field];
      }
    }

    if (changes.education !== undefined) {
      profile.education = changes.education;
    }
    if (changes.links) {
      Object.assign(profile.links, changes.links);
    }
    if (changes.visibility) {
      Object.assign(profile.visibility, changes.visibility);
    }
    if (changes.preferences) {
      Object.assign(profile.preferences, changes.preferences);
    }

    profile.completion = calculateProfileCompletion(profile);
    await profile.save();
    return profile.toObject();
  },
};
