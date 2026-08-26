import { randomUUID } from "node:crypto";
import { skillKey, skillTaxonomy, taxonomyVersion } from "../data/skillTaxonomy.js";
import { Certificate } from "../models/Certificate.js";
import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { Resume } from "../models/Resume.js";
import { Skill } from "../models/Skill.js";
import { SkillEvidence } from "../models/SkillEvidence.js";
import { ApiError } from "../utils/ApiError.js";

const aliasLookup = new Map();
for (const entry of skillTaxonomy) {
  for (const alias of [entry.canonicalName, ...entry.aliases]) aliasLookup.set(alias.toLowerCase(), entry);
}

function containsAlias(text, alias) {
  const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();
  const haystack = ` ${normalize(text)} `;
  const needle = ` ${normalize(alias)} `;
  return haystack.includes(needle);
}

function matchedEntries(text) {
  return skillTaxonomy.filter((entry) =>
    entry.aliases.some((alias) => containsAlias(text, alias)),
  );
}

async function ensureSkill(entry) {
  return Skill.findOneAndUpdate(
    { key: skillKey(entry.canonicalName) },
    {
      key: skillKey(entry.canonicalName),
      canonicalName: entry.canonicalName,
      category: entry.category,
      aliases: entry.aliases,
      taxonomyVersion,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
}

async function upsertEvidence(userId, candidate) {
  const skill = await ensureSkill(candidate.skill);
  const existing = await SkillEvidence.findOne({ user: userId, generatedKey: candidate.generatedKey });
  if (existing) {
    existing.sourceLabel = candidate.sourceLabel;
    existing.excerpt = candidate.excerpt;
    existing.provenance = candidate.provenance;
    existing.confidence = candidate.confidence;
    existing.observedAt = candidate.observedAt;
    if (!existing.ownerOverride) {
      existing.skill = skill._id;
      existing.strength = candidate.strength;
    }
    await existing.save();
    return existing;
  }
  const evidenceData = { ...candidate };
  delete evidenceData.skill;
  return SkillEvidence.create({
    user: userId,
    skill: skill._id,
    taxonomyVersion,
    ...evidenceData,
  });
}

function candidate(source, entry, details) {
  return {
    skill: entry,
    generatedKey: `${source.type}:${source.id}:${skillKey(entry.canonicalName)}`,
    sourceType: source.type,
    sourceId: source.id,
    sourceLabel: source.label,
    excerpt: details.excerpt,
    provenance: source.provenance,
    strength: details.strength,
    confidence: details.confidence,
    observedAt: source.observedAt,
  };
}

async function sourceCandidates(userId) {
  const [repositories, profiles, resumes, certificates] = await Promise.all([
    RepositorySnapshot.find({ user: userId }),
    CodingProfileSnapshot.find({ user: userId }),
    Resume.find({ user: userId, status: "confirmed" }),
    Certificate.find({ user: userId, status: "confirmed" }),
  ]);
  const candidates = [];

  for (const repository of repositories) {
    const languageNames = [...repository.languages.keys()];
    const text = [repository.name, repository.description, ...repository.topics, ...languageNames].join(" ");
    for (const entry of matchedEntries(text)) {
      const directLanguage = languageNames.some((name) => containsAlias(name, entry.canonicalName));
      candidates.push(candidate(
        { type: "github", id: repository._id.toString(), label: repository.fullName, provenance: "github_api", observedAt: repository.pushedAt ?? repository.capturedAt },
        entry,
        { excerpt: repository.description || repository.topics.join(", ") || languageNames.join(", "), strength: directLanguage ? 4 : 3, confidence: 0.9 },
      ));
    }
  }

  for (const profile of profiles) {
    for (const [topic, count] of profile.topicCounts.entries()) {
      for (const entry of matchedEntries(topic)) {
        candidates.push(candidate(
          { type: profile.provider === "codeforces" ? "codeforces" : "leetcode_manual", id: profile._id.toString(), label: `${profile.provider} @${profile.handle}`, provenance: profile.provenance, observedAt: profile.recentSolvedAt ?? profile.capturedAt },
          entry,
          { excerpt: `${count} solved problem${count === 1 ? "" : "s"} tagged ${topic}.`, strength: Math.min(5, 1 + Math.ceil(count / 5)), confidence: profile.provider === "codeforces" ? 0.95 : 0.55 },
        ));
      }
    }
  }

  for (const resume of resumes) {
    for (const entry of matchedEntries(resume.extractedText)) {
      candidates.push(candidate(
        { type: "resume", id: resume._id.toString(), label: `Confirmed resume v${resume.version}`, provenance: "owner_confirmed_parser_text", observedAt: resume.confirmedAt },
        entry,
        { excerpt: `Matched ${entry.canonicalName} in owner-confirmed resume text.`, strength: 2, confidence: 0.7 },
      ));
    }
  }

  for (const certificate of certificates) {
    const text = `${certificate.title} ${certificate.issuer} ${certificate.extractedText}`;
    for (const entry of matchedEntries(text)) {
      candidates.push(candidate(
        { type: "certificate", id: certificate._id.toString(), label: certificate.title, provenance: "owner_supplied_certificate", observedAt: certificate.issueDate ?? certificate.confirmedAt },
        entry,
        { excerpt: `${certificate.title} — ${certificate.issuer}`, strength: 2, confidence: 0.6 },
      ));
    }
  }
  return candidates;
}

async function resolveSkill(name) {
  const entry = aliasLookup.get(name.toLowerCase());
  if (!entry) {
    throw new ApiError(400, "UNKNOWN_SKILL", "Choose a skill from the current taxonomy.", {
      taxonomyVersion,
    });
  }
  return ensureSkill(entry);
}

export const skillService = {
  async refresh(userId) {
    const candidates = await sourceCandidates(userId);
    const keys = [];
    for (const item of candidates) {
      keys.push(item.generatedKey);
      await upsertEvidence(userId, item);
    }
    await SkillEvidence.deleteMany({
      user: userId,
      sourceType: { $ne: "manual" },
      generatedKey: { $nin: keys },
    });
    return this.get(userId);
  },

  async get(userId) {
    const evidence = await SkillEvidence.find({ user: userId }).populate("skill").sort({ updatedAt: -1 });
    const catalog = await Promise.all(skillTaxonomy.map(ensureSkill));
    return {
      taxonomyVersion,
      catalog,
      evidence,
      summary: {
        acceptedSkills: new Set(evidence.filter((item) => item.reviewState !== "owner_rejected").map((item) => item.skill.key)).size,
        evidenceItems: evidence.length,
        rejectedItems: evidence.filter((item) => item.reviewState === "owner_rejected").length,
      },
    };
  },

  async addManual(userId, input) {
    const skill = await resolveSkill(input.skillName);
    const evidence = await SkillEvidence.create({
      user: userId,
      skill: skill._id,
      sourceType: "manual",
      sourceId: "",
      sourceLabel: input.sourceLabel,
      excerpt: input.excerpt,
      provenance: "owner_entered",
      strength: input.strength,
      confidence: 0.5,
      observedAt: input.observedAt || null,
      reviewState: "owner_confirmed",
      ownerNote: input.ownerNote,
      ownerOverride: true,
      generatedKey: `manual:${randomUUID()}`,
      taxonomyVersion,
    });
    return evidence.populate("skill");
  },

  async update(userId, evidenceId, input) {
    const evidence = await SkillEvidence.findOne({ _id: evidenceId, user: userId });
    if (!evidence) throw new ApiError(404, "SKILL_EVIDENCE_NOT_FOUND", "Skill evidence was not found.");
    if (input.skillName) evidence.skill = (await resolveSkill(input.skillName))._id;
    evidence.reviewState = input.reviewState;
    evidence.strength = input.strength;
    evidence.ownerNote = input.ownerNote;
    evidence.ownerOverride = true;
    await evidence.save();
    return evidence.populate("skill");
  },

  async removeManual(userId, evidenceId) {
    const result = await SkillEvidence.deleteOne({ _id: evidenceId, user: userId, sourceType: "manual" });
    if (!result.deletedCount) throw new ApiError(404, "MANUAL_EVIDENCE_NOT_FOUND", "Manual skill evidence was not found.");
  },
};
