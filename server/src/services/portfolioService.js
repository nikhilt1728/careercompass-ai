import { randomBytes } from "node:crypto";
import { Certificate } from "../models/Certificate.js";
import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { Portfolio } from "../models/Portfolio.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { Resume } from "../models/Resume.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";
import { ApiError } from "../utils/ApiError.js";
import { privateStorage } from "./privateStorage.js";

function slugBase(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "portfolio";
}

async function createPortfolio(userId) {
  const [profile, user] = await Promise.all([UserProfile.findOne({ user: userId }), User.findById(userId)]);
  const base = slugBase(profile?.fullName || user?.email?.split("@")[0]);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = `${base}-${randomBytes(3).toString("hex")}`;
    try {
      return await Portfolio.create({ user: userId, slug });
    } catch (error) {
      if (error?.code !== 11_000) throw error;
    }
  }
  throw new ApiError(500, "PORTFOLIO_SLUG_FAILED", "A unique portfolio address could not be created.");
}

async function ownedPortfolio(userId) {
  return (await Portfolio.findOne({ user: userId })) ?? createPortfolio(userId);
}

async function validateSelections(userId, input) {
  const [skills, repositories, certificates, resume] = await Promise.all([
    SkillEvidence.find({ _id: { $in: input.selectedSkillEvidence }, user: userId, reviewState: { $ne: "owner_rejected" } }),
    RepositorySnapshot.find({ _id: { $in: input.selectedRepositories }, user: userId }),
    Certificate.find({ _id: { $in: input.selectedCertificates }, user: userId, status: "confirmed" }),
    input.selectedResume ? Resume.findOne({ _id: input.selectedResume, user: userId, status: "confirmed" }) : null,
  ]);
  if (skills.length !== input.selectedSkillEvidence.length) throw new ApiError(400, "INVALID_PORTFOLIO_SELECTION", "One or more selected skill evidence items are unavailable.");
  if (repositories.length !== input.selectedRepositories.length) throw new ApiError(400, "INVALID_PORTFOLIO_SELECTION", "One or more selected repositories are unavailable.");
  if (certificates.length !== input.selectedCertificates.length) throw new ApiError(400, "INVALID_PORTFOLIO_SELECTION", "Only confirmed owner certificates can be selected.");
  if (input.selectedResume && !resume) throw new ApiError(400, "INVALID_PORTFOLIO_SELECTION", "Only a confirmed owner resume can be selected.");
}

async function options(userId) {
  const [skills, repositories, certificates, resumes, profile] = await Promise.all([
    SkillEvidence.find({ user: userId, reviewState: { $ne: "owner_rejected" } }).populate("skill").sort({ updatedAt: -1 }),
    RepositorySnapshot.find({ user: userId }).sort({ pushedAt: -1 }),
    Certificate.find({ user: userId, status: "confirmed" }).sort({ issueDate: -1 }),
    Resume.find({ user: userId, status: "confirmed" }).sort({ version: -1 }),
    UserProfile.findOne({ user: userId }),
  ]);
  return { skills, repositories, certificates, resumes, profileReady: Boolean(profile?.fullName && profile?.headline) };
}

function safeCoding(profile) {
  return {
    provider: profile.provider,
    handle: profile.handle,
    rating: profile.rating,
    maxRating: profile.maxRating,
    rank: profile.rank,
    contests: profile.contests,
    solvedTotal: profile.solvedTotal,
    solvedByDifficulty: profile.solvedByDifficulty,
    topicCounts: Object.fromEntries(profile.topicCounts ?? []),
    recentSolvedAt: profile.recentSolvedAt,
    provenance: profile.provenance,
    limitations: profile.limitations,
  };
}

export const portfolioService = {
  async editor(userId) {
    const [portfolio, available] = await Promise.all([ownedPortfolio(userId), options(userId)]);
    return { portfolio, options: available };
  },

  async update(userId, input) {
    await validateSelections(userId, input);
    const portfolio = await ownedPortfolio(userId);
    const conflict = await Portfolio.findOne({ slug: input.slug, _id: { $ne: portfolio._id } });
    if (conflict) throw new ApiError(409, "PORTFOLIO_SLUG_TAKEN", "That public portfolio address is already in use.");
    Object.assign(portfolio, input);
    await portfolio.save();
    await Promise.all([
      RepositorySnapshot.updateMany({ user: userId }, { $set: { publicSelected: false } }),
      Certificate.updateMany({ user: userId }, { $set: { publicSelected: false } }),
    ]);
    await Promise.all([
      RepositorySnapshot.updateMany({ _id: { $in: input.selectedRepositories }, user: userId }, { $set: { publicSelected: true } }),
      Certificate.updateMany({ _id: { $in: input.selectedCertificates }, user: userId }, { $set: { publicSelected: true } }),
    ]);
    return portfolio;
  },

  async setPublished(userId, published) {
    const portfolio = await ownedPortfolio(userId);
    if (published) {
      const profile = await UserProfile.findOne({ user: userId });
      if (!profile?.fullName || !profile?.headline) throw new ApiError(409, "PORTFOLIO_PROFILE_INCOMPLETE", "Add a full name and headline before publishing.");
    }
    portfolio.published = published;
    portfolio.publishedAt = published ? new Date() : null;
    await portfolio.save();
    return portfolio;
  },

  async publicView(slug) {
    const portfolio = await Portfolio.findOne({ slug, published: true });
    if (!portfolio) throw new ApiError(404, "PUBLIC_PORTFOLIO_NOT_FOUND", "Public portfolio was not found.");
    const [profile, user, skills, repositories, certificates, coding] = await Promise.all([
      UserProfile.findOne({ user: portfolio.user }),
      User.findById(portfolio.user),
      SkillEvidence.find({ _id: { $in: portfolio.selectedSkillEvidence }, user: portfolio.user, reviewState: { $ne: "owner_rejected" } }).populate("skill"),
      RepositorySnapshot.find({ _id: { $in: portfolio.selectedRepositories }, user: portfolio.user, publicSelected: true }),
      Certificate.find({ _id: { $in: portfolio.selectedCertificates }, user: portfolio.user, publicSelected: true, status: "confirmed" }),
      portfolio.visibility.showCodingStats ? CodingProfileSnapshot.find({ user: portfolio.user }) : [],
    ]);
    if (!profile || !user) throw new ApiError(404, "PUBLIC_PORTFOLIO_NOT_FOUND", "Public portfolio was not found.");
    return {
      slug: portfolio.slug,
      theme: portfolio.theme,
      summary: portfolio.summary || profile.bio,
      sectionOrder: portfolio.sectionOrder,
      profile: {
        fullName: profile.fullName,
        headline: profile.headline,
        bio: profile.bio,
        location: portfolio.visibility.showLocation && profile.visibility.location ? profile.location : "",
        email: portfolio.visibility.showEmail && profile.visibility.email ? user.email : "",
        phone: portfolio.visibility.showPhone && profile.visibility.phone ? profile.phone : "",
        links: portfolio.visibility.showLinks ? profile.links : {},
      },
      skills: skills.map((item) => ({ id: item._id, name: item.skill.canonicalName, category: item.skill.category, sourceLabel: item.sourceLabel, provenance: item.provenance, strength: item.strength, reviewState: item.reviewState })),
      repositories: repositories.map((item) => ({ id: item._id, name: item.name, fullName: item.fullName, url: item.url, description: item.description, topics: item.topics, languages: Object.fromEntries(item.languages), stars: item.stars, forks: item.forks, pushedAt: item.pushedAt })),
      certificates: certificates.map((item) => ({ id: item._id, title: item.title, issuer: item.issuer, issueDate: item.issueDate, expiryDate: item.expiryDate, credentialUrl: item.credentialUrl, verification: item.verification })),
      coding: coding.map(safeCoding),
      resumeDownload: Boolean(portfolio.visibility.resumeDownload && portfolio.selectedResume),
      publishedAt: portfolio.publishedAt,
      seo: { title: `${profile.fullName} — ${profile.headline}`, description: (portfolio.summary || profile.bio).slice(0, 160) },
    };
  },

  async publicResume(slug) {
    const portfolio = await Portfolio.findOne({ slug, published: true, "visibility.resumeDownload": true }).select("selectedResume user");
    if (!portfolio?.selectedResume) throw new ApiError(404, "PUBLIC_RESUME_NOT_FOUND", "Public resume download is not enabled.");
    const resume = await Resume.findOne({ _id: portfolio.selectedResume, user: portfolio.user, status: "confirmed" }).select("+storageKey");
    if (!resume) throw new ApiError(404, "PUBLIC_RESUME_NOT_FOUND", "Public resume download is not available.");
    return { resume, buffer: await privateStorage.get(resume.storageKey) };
  },
};
