const { OPENAI_API_KEY, OPENAI_PRIORITY_MODEL } = require("../config");

const validPriorities = new Set(["low", "medium", "high"]);

const keywordRules = [
  {
    priority: "high",
    keywords: [
      "fire",
      "electric shock",
      "live wire",
      "sewage overflow",
      "accident",
      "collapsed",
      "flood",
      "contaminated",
      "medical",
      "danger",
      "urgent",
      "no water",
      "power outage",
    ],
  },
  {
    priority: "medium",
    keywords: [
      "blocked",
      "leak",
      "garbage",
      "street light",
      "pothole",
      "broken",
      "overflow",
      "smell",
      "traffic",
    ],
  },
];

const extractResponseText = (data) => {
  if (typeof data?.output_text === "string") return data.output_text;
  const output = data?.output || [];
  for (const item of output) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) return content.text;
      if (typeof content.text === "string") return content.text;
    }
  }
  return "";
};

const parsePriorityJson = (text) => {
  const cleaned = text.trim().replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!validPriorities.has(parsed.priority)) {
    throw new Error("AI returned an invalid priority");
  }
  return {
    priority: parsed.priority,
    reason: String(parsed.reason || "Classified by AI").slice(0, 220),
    source: "ai",
  };
};

const classifyWithOpenAI = async ({ title, description, dept, location }) => {
  if (!OPENAI_API_KEY) return null;

  const prompt = {
    title,
    description,
    department: dept,
    city: location?.city,
  };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_PRIORITY_MODEL,
      temperature: 0,
      max_output_tokens: 120,
      input: [
        {
          role: "system",
          content:
            "Classify civic grievance urgency. Return only JSON with priority as low, medium, or high and a short reason. High means safety risk, total service outage, public health issue, severe infrastructure damage, or urgent city-wide impact. Medium means service degradation or localized disruption. Low means minor inconvenience, cosmetic issue, or non-urgent feedback.",
        },
        {
          role: "user",
          content: JSON.stringify(prompt),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`AI priority request failed with ${response.status}`);
  }

  const data = await response.json();
  return parsePriorityJson(extractResponseText(data));
};

const classifyWithRules = ({ title, description }) => {
  const text = `${title} ${description}`.toLowerCase();
  const matchedRule = keywordRules.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword))
  );

  if (matchedRule) {
    return {
      priority: matchedRule.priority,
      reason: `Matched civic urgency keywords for ${matchedRule.priority} priority.`,
      source: "rules",
    };
  }

  return {
    priority: "low",
    reason: "No urgent risk keywords were detected.",
    source: "rules",
  };
};

const classifyComplaintPriority = async (complaintInput) => {
  try {
    const aiResult = await classifyWithOpenAI(complaintInput);
    if (aiResult) return aiResult;
  } catch (error) {
    console.error("AI priority classification failed:", error.message);
  }

  return classifyWithRules(complaintInput);
};

module.exports = { classifyComplaintPriority };
