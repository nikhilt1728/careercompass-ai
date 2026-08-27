export const taxonomyVersion = "skills-v1";

export const skillTaxonomy = Object.freeze([
  { canonicalName: "JavaScript", category: "language", aliases: ["javascript", "js", "ecmascript"] },
  { canonicalName: "TypeScript", category: "language", aliases: ["typescript", "ts"] },
  { canonicalName: "Python", category: "language", aliases: ["python", "python3"] },
  { canonicalName: "Java", category: "language", aliases: ["java"] },
  { canonicalName: "C++", category: "language", aliases: ["c++", "cpp"] },
  { canonicalName: "C#", category: "language", aliases: ["c#", "csharp"] },
  { canonicalName: "Go", category: "language", aliases: ["golang"] },
  { canonicalName: "React", category: "framework", aliases: ["react", "reactjs", "react.js"] },
  { canonicalName: "Node.js", category: "framework", aliases: ["node", "nodejs", "node.js"] },
  { canonicalName: "Express", category: "framework", aliases: ["express", "expressjs", "express.js"] },
  { canonicalName: "Next.js", category: "framework", aliases: ["next", "nextjs", "next.js"] },
  { canonicalName: "MongoDB", category: "database", aliases: ["mongodb", "mongo"] },
  { canonicalName: "PostgreSQL", category: "database", aliases: ["postgresql", "postgres"] },
  { canonicalName: "SQL", category: "database", aliases: ["sql", "relational database"] },
  { canonicalName: "Redis", category: "database", aliases: ["redis"] },
  { canonicalName: "Docker", category: "cloud_devops", aliases: ["docker", "containerization"] },
  { canonicalName: "AWS", category: "cloud_devops", aliases: ["aws", "amazon web services"] },
  { canonicalName: "Git", category: "cloud_devops", aliases: ["git", "version control"] },
  { canonicalName: "CI/CD", category: "cloud_devops", aliases: ["ci/cd", "continuous integration", "github actions"] },
  { canonicalName: "REST APIs", category: "practice", aliases: ["rest api", "restful", "rest APIs"] },
  { canonicalName: "Testing", category: "practice", aliases: ["testing", "unit test", "integration test", "integration testing", "vitest", "jest"] },
  { canonicalName: "System Design", category: "practice", aliases: ["system design", "software architecture"] },
  { canonicalName: "Data Structures", category: "computer_science", aliases: ["data structures", "data structure"] },
  { canonicalName: "Algorithms", category: "computer_science", aliases: ["algorithms", "algorithm"] },
  { canonicalName: "Graphs", category: "computer_science", aliases: ["graph", "graphs", "graph theory"] },
  { canonicalName: "Dynamic Programming", category: "computer_science", aliases: ["dynamic programming", "dp"] },
]);

export function skillKey(name) {
  return String(name).trim().toLowerCase().replace(/[^a-z0-9+#]+/g, "-").replace(/^-|-$/g, "");
}
