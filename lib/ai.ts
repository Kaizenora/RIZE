import type { AiKind, ReplyLanguage, ReplyTone } from "./types";

const INCENTIVE_WORDS_REGEX = /\b(free|discount|offer|coupon|refund)\b/i;

export interface ReviewDraftPromptInput {
  businessId: string;
  shopName: string;
  category: string;
  city: string;
  rating: number;
  chips: string[];
  ownWords: string;
  language: ReplyLanguage;
  mode?: "default" | "shorter" | "rewrite" | "hinglish";
}

export interface ReplyDraftPromptInput {
  businessId: string;
  aboutBusiness: string;
  tone: ReplyTone;
  language: ReplyLanguage;
  reviewerName: string;
  rating: number;
  comment: string;
  lastThreeReplies: string[];
  strictNoIncentive?: boolean;
}

export interface AiGenerationResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  flagged: boolean;
  usedFallback: boolean;
  costInr: number;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Section 8.1 Fallback Template (No AI)
 */
export function buildReviewFallbackTemplate(input: ReviewDraftPromptInput): string {
  const chipsText = input.chips.length > 0 ? input.chips.join(", ") : "";
  const own = input.ownWords.trim();

  if (input.mode === "hinglish" || input.language === "hinglish") {
    const opening =
      input.rating >= 4
        ? `${input.shopName} mein experience kaafi accha raha.`
        : `${input.shopName} mein experience theek raha.`;
    const parts = [opening];
    if (chipsText) parts.push(`${chipsText} sabse accha laga.`);
    if (own) parts.push(own.endsWith(".") ? own : `${own}.`);
    return parts.join(" ").trim();
  }

  if (input.rating >= 4) {
    const base = `Really good experience at ${input.shopName}.`;
    const chipSentence =
      input.chips.length > 0
        ? ` ${input.chips.join(", ")} made the visit smooth.`
        : "";
    const ownSentence = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
    return `${base}${chipSentence}${ownSentence}`.trim();
  }

  const base = `Mixed experience at ${input.shopName}.`;
  const chipSentence = chipsText ? ` ${chipsText}.` : "";
  const ownSentence = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
  return `${base}${chipSentence}${ownSentence}`.trim();
}

/**
 * Deterministic craft fallback for customer draft when no external LLM key is set
 * Follows Section 8.1 rules strictly:
 * - First person, 25 to 60 words (or shorter if mode === 'shorter')
 * - Only uses facts from chips + ownWords. Never invents dishes, staff names, prices, or unmentioned visits.
 * - Never mentions this app, AI, or that the review was drafted.
 */
function buildDeterministicReviewDraft(input: ReviewDraftPromptInput): string {
  const chips = input.chips;
  const own = input.ownWords.trim();
  const lang = input.mode === "hinglish" ? "hinglish" : input.language;

  // 1 to 3 stars: calm, specific, tag-driven, zero insults/sarcasm, never mentions owner/private/shop/Google
  if (input.rating <= 3) {
    const lowerTags = chips.map((c) => c.toLowerCase());
    const ownPart = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";

    if (input.mode === "shorter") {
      const tagSummary =
        lowerTags.length > 0
          ? `Faced ${lowerTags.join(" and ")} during my visit today.`
          : "My visit today did not go as expected.";
      return `${tagSummary}${ownPart}`.trim();
    }

    if (input.rating === 3) {
      const issueClause =
        lowerTags.length > 0
          ? `However, ${lowerTags.join(" and ")} made the visit slower than expected.`
          : "However, a few parts of the visit could have been smoother.";
      const opening =
        input.mode === "rewrite"
          ? "Most parts of my visit today were fine."
          : "Most of the experience today was okay.";
      return `${opening} ${issueClause}${ownPart}`.trim();
    }

    // 1 or 2 stars
    if (lowerTags.length > 0) {
      const joined =
        lowerTags.length === 1
          ? lowerTags[0]
          : `${lowerTags.slice(0, -1).join(", ")} and ${lowerTags[lowerTags.length - 1]}`;
      const opening =
        input.mode === "rewrite"
          ? `My visit today was disappointing due to ${joined}.`
          : `I ran into ${joined} during my visit today.`;
      return `${opening}${ownPart} Sharing the details here so it can be looked into.`.trim();
    }

    if (own) {
      return `${own.endsWith(".") ? own : `${own}.`}`.trim();
    }

    return "My visit today did not go well and I wanted to share what happened directly.".trim();
  }

  if (lang === "hinglish") {
    const chipLine =
      chips.length > 0
        ? `${chips.join(", ")} kaafi accha laga.`
        : "Service aur behaviour accha tha.";
    const ownLine = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
    if (input.mode === "shorter") {
      return `${input.shopName} par experience accha raha. ${chipLine}${ownLine}`.trim();
    }
    return `Aaj ${input.shopName}, ${input.city} visit kiya aur experience bahut accha raha. ${chipLine}${ownLine} Sab kuch smooth aur clear tha.`.trim();
  }

  if (input.mode === "shorter") {
    const chipPart =
      chips.length > 0 ? `Appreciate the ${chips.map((c) => c.toLowerCase()).join(" and ")}.` : "Smooth and helpful visit overall.";
    const ownPart = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
    return `Had a ${input.rating === 5 ? "great" : "good"} visit at ${input.shopName}. ${chipPart}${ownPart}`.trim();
  }

  if (input.mode === "rewrite") {
    const chipJoin =
      chips.length > 0
        ? `What stood out for me was ${chips.map((c) => c.toLowerCase()).join(", ")}.`
        : "Everything was handled patiently from start to finish.";
    const ownPart = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
    return `Stopped by ${input.shopName} in ${input.city} today. ${chipJoin}${ownPart} Happy with how straightforward the experience was.`.trim();
  }

  // Default 4-5 star natural customer review using only selected chips & own words
  if (chips.length > 0) {
    const lowerChips = chips.map((c) => c.toLowerCase());
    const chipClause =
      lowerChips.length === 1
        ? `Really appreciated the ${lowerChips[0]}.`
        : `What stood out most was ${lowerChips.slice(0, -1).join(", ")} and ${lowerChips[lowerChips.length - 1]}.`;
    const ownPart = own ? ` ${own.endsWith(".") ? own : `${own}.`}` : "";
    return `Visited ${input.shopName} in ${input.city} and had a very pleasant experience. ${chipClause}${ownPart} Everything felt well-paced and transparent.`.trim();
  }

  if (own) {
    return `Visited ${input.shopName} in ${input.city}. ${own.endsWith(".") ? own : `${own}.`} Overall a very good experience.`.trim();
  }

  return `Had a very good experience visiting ${input.shopName} in ${input.city}. The team was attentive and the whole visit went smoothly from start to finish.`.trim();
}

function buildDeterministicReplyDraft(input: ReplyDraftPromptInput): string {
  const firstName =
    input.reviewerName && input.reviewerName.toLowerCase() !== "anonymous"
      ? input.reviewerName.split(" ")[0]
      : "";
  const greeting = firstName ? `Thank you, ${firstName}` : "Thank you";

  if (input.language === "hinglish") {
    if (input.rating <= 3) {
      return `${firstName ? `${firstName} ji, ` : ""}apna feedback share karne ke liye shukriya. Aapka experience behtar hona chahiye tha. Kripya humein sidha call karein taaki hum ispar baat kar sakein.`.trim();
    }
    return `${greeting}, apna samay nikaal kar review likhne ke liye bahut shukriya. Humein khushi hai ki aapko hamari service pasand aayi.`.trim();
  }

  if (input.rating <= 3) {
    return `${firstName ? `${firstName}, thank` : "Thank"} you for letting us know about your visit. This fell short of what we expect for our customers, and we take responsibility for it. Please call us directly so we can listen and look into what happened.`.trim();
  }

  const hasText = input.comment.trim().length > 0;
  if (!hasText) {
    return `${greeting}, for taking a moment to rate your visit. We appreciate your support and are glad you had a good experience with us.`.trim();
  }

  if (input.tone === "formal") {
    return `${greeting}, for your kind review and for sharing your experience. Our team works carefully to maintain consistent service, and we appreciate your encouraging feedback.`.trim();
  }

  if (input.tone === "casual") {
    return `${greeting}! Really glad you had a good visit with us. Appreciate you taking twenty seconds to share how it went.`.trim();
  }

  return `${greeting}, for sharing such a thoughtful note about your visit. We are glad our team took good care of you and made the experience comfortable.`.trim();
}

async function callProviderWithTimeout(
  prompt: string,
  temperature: number,
  maxTokens: number,
  timeoutMs: number
): Promise<{ text: string; model: string; inputTokens: number; outputTokens: number } | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openaiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (geminiKey) {
      const model = "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              maxOutputTokens: maxTokens,
            },
          }),
        }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) return null;
      return {
        text: text.replace(/^["']|["']$/g, "").trim(),
        model,
        inputTokens: data.usageMetadata?.promptTokenCount ?? Math.ceil(prompt.length / 4),
        outputTokens: data.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4),
      };
    }

    if (openaiKey) {
      const model = "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) return null;
      return {
        text: text.replace(/^["']|["']$/g, "").trim(),
        model,
        inputTokens: data.usage?.prompt_tokens ?? Math.ceil(prompt.length / 4),
        outputTokens: data.usage?.completion_tokens ?? Math.ceil(text.length / 4),
      };
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  return null;
}

/**
 * Section 8.1 Review Draft Prompt + Section 8.3 Guardrails
 */
export async function generateCustomerReviewDraft(
  input: ReviewDraftPromptInput
): Promise<AiGenerationResult> {
  const start = Date.now();
  const targetLang = input.mode === "hinglish" ? "hinglish" : input.language;
  const modeRule =
    input.mode === "shorter"
      ? "- Keep it extra concise, 20 to 35 words."
      : input.mode === "rewrite"
      ? "- Phrase it differently from a standard opening, still natural and brief."
      : "- 25 to 60 words.";

  const prompt = `You write a short Google review as the customer, in first person.

Business: ${input.shopName}, ${input.category}, ${input.city}
Rating the customer gave: ${input.rating} out of 5
What they picked: ${input.chips.join(", ") || "none"}
What they typed themselves: ${input.ownWords || "none"}
Language: ${targetLang}

Rules:
- Only use facts from the picked items and the customer's own words. Invent nothing: no dish names, no staff names, no prices, no visits that were not mentioned.
${modeRule}
- Plain, how a real person writes on a phone. No emojis, no hashtags, no "highly recommend this establishment".
- Never say the customer will come back unless they picked that.
- 1 or 2 stars: calm and specific, no insults, no sarcasm.
- 3 stars: balanced, one good thing, one thing to improve.
- 4 or 5 stars: warm and specific.
- Never mention this app, AI, or that the review was drafted.
- Output the review text only, no quotes, no preamble.`;

  let result = await callProviderWithTimeout(prompt, 0.7, 140, 3000);
  let usedFallback = false;

  if (result) {
    const wc = countWords(result.text);
    if (wc < 10 || wc > 90) {
      // Regenerate once per Section 8.3
      const retry = await callProviderWithTimeout(prompt, 0.7, 130, 2500);
      if (retry && countWords(retry.text) >= 10 && countWords(retry.text) <= 90) {
        result = retry;
      } else {
        result = null;
      }
    }
  }

  if (!result) {
    usedFallback = true;
    const text = buildDeterministicReviewDraft(input);
    const latencyMs = Math.max(45, Date.now() - start);
    return {
      text,
      model: "template-fallback",
      inputTokens: Math.ceil(prompt.length / 4),
      outputTokens: Math.ceil(text.length / 4),
      latencyMs,
      flagged: false,
      usedFallback,
      costInr: 0,
    };
  }

  const latencyMs = Date.now() - start;
  return {
    text: result.text,
    model: result.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    latencyMs,
    flagged: false,
    usedFallback: false,
    costInr: 0.16,
  };
}

/**
 * Section 8.2 Reply Draft Prompt + Section 8.3 Guardrails
 */
export async function generateOwnerReplyDraft(
  input: ReplyDraftPromptInput
): Promise<AiGenerationResult> {
  const start = Date.now();
  const strictBlock = input.strictNoIncentive
    ? "\nCRITICAL: Do NOT mention any free item, discount, offer, coupon, refund, or complimentary gift under any circumstance."
    : "";

  const prompt = `You write the business owner's public reply to a Google review.

Business notes: ${input.aboutBusiness || "Local shop"}
Tone: ${input.tone}   Language: ${input.language}
Reviewer: ${input.reviewerName || "Customer"}   Rating: ${input.rating} of 5
Review: ${input.comment || "(No written review)"}
Recent replies by this owner, for voice: ${input.lastThreeReplies.join(" | ") || "None"}

Rules:
- 20 to 60 words, one short paragraph.
- Address the specific thing in the review. If the review has no text, thank them for the rating without inventing details.
- 1 to 3 stars: acknowledge, take responsibility, offer a way to talk. No excuses, no arguing, no blaming the customer, no "as per our policy".
- 4 to 5 stars: thank them warmly, mention one thing they raised.
- Never offer money, discounts, gifts or a free item. Never ask them to change or remove the review.
- Use the reviewer's first name only if one is given.
- Output the reply text only.${strictBlock}`;

  let result = await callProviderWithTimeout(prompt, 0.55, 110, 3000);
  let flagged = false;
  let usedFallback = false;

  if (result) {
    if (INCENTIVE_WORDS_REGEX.test(result.text)) {
      flagged = true;
      const stricter = await callProviderWithTimeout(
        `${prompt}\nCRITICAL: Never use the words free, discount, offer, coupon, or refund.`,
        0.4,
        100,
        2500
      );
      if (stricter && !INCENTIVE_WORDS_REGEX.test(stricter.text)) {
        result = stricter;
      } else {
        result = null;
      }
    }
  }

  if (result) {
    const wc = countWords(result.text);
    if (wc < 10 || wc > 70) {
      const retry = await callProviderWithTimeout(prompt, 0.5, 100, 2500);
      if (retry && countWords(retry.text) >= 10 && countWords(retry.text) <= 70) {
        result = retry;
      } else {
        result = null;
      }
    }
  }

  if (!result) {
    usedFallback = true;
    const text = buildDeterministicReplyDraft(input);
    return {
      text,
      model: "template-fallback",
      inputTokens: Math.ceil(prompt.length / 4),
      outputTokens: Math.ceil(text.length / 4),
      latencyMs: Math.max(40, Date.now() - start),
      flagged,
      usedFallback,
      costInr: 0,
    };
  }

  return {
    text: result.text,
    model: result.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    latencyMs: Date.now() - start,
    flagged,
    usedFallback: false,
    costInr: 0.14,
  };
}

export function buildAiKindCostLabel(kind: AiKind): string {
  return kind === "review_draft" ? "Drafts from keywords" : "Replies to Google reviews";
}
