import { skillTaxonomy } from "../data/skillTaxonomy.js";

function normalize(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();
}

function contains(text, alias) {
  return ` ${normalize(text)} `.includes(` ${normalize(alias)} `);
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function canonicalizeSkillNames(values) {
  return unique(values.map((value) => {
    const entry = skillTaxonomy.find((skill) =>
      [skill.canonicalName, ...skill.aliases].some((alias) => normalize(alias) === normalize(value)),
    );
    return entry?.canonicalName;
  }));
}

function skillsInText(text) {
  return skillTaxonomy
    .filter((skill) => skill.aliases.some((alias) => contains(text, alias)))
    .map((skill) => skill.canonicalName);
}

export function parseJobDescription(input) {
  const lines = input.sourceText.split(/\r?\n|(?<=[.!?])\s+/).map((line) => line.trim()).filter(Boolean);
  const inferredPreferred = [];
  const inferredRequired = [];
  for (const line of lines) {
    const found = skillsInText(line);
    if (/\b(preferred|nice to have|bonus|desirable)\b/i.test(line)) inferredPreferred.push(...found);
    else inferredRequired.push(...found);
  }
  const explicitRequired = canonicalizeSkillNames(input.requiredSkills);
  const explicitPreferred = canonicalizeSkillNames(input.preferredSkills);
  const requiredSkills = explicitRequired.length ? explicitRequired : unique(inferredRequired);
  const preferredSkills = explicitPreferred.length ? explicitPreferred : unique(inferredPreferred).filter((name) => !requiredSkills.includes(name));
  const yearMatch = input.sourceText.match(/(\d{1,2})\+?\s*(?:years?|yrs?)/i);
  return {
    requiredSkills,
    preferredSkills,
    responsibilities: input.responsibilities.length
      ? unique(input.responsibilities)
      : lines.filter((line) => /\b(build|develop|design|implement|maintain|collaborate|deliver|test|operate)\b/i.test(line)).slice(0, 20),
    experienceYears: input.experienceYears ?? (yearMatch ? Number(yearMatch[1]) : null),
    education: input.education || lines.find((line) => /\b(bachelor|master|degree|b\.tech|m\.tech|computer science)\b/i.test(line)) || "",
    certifications: unique(input.certifications),
    domainKeywords: unique(input.domainKeywords.map((value) => value.trim().toLowerCase())),
  };
}
