import type { EntryPlatform, MotivationType, ParsedSocialComment, SentimentType } from '../types';

export function classifySentiment(text: string): SentimentType {
  const lower = text.toLowerCase();
  if (/(!|love|obsessed|need this|amazing|dream|fingers crossed|yes please|incredible|woah|best)/.test(lower)) {
    return 'excited';
  }
  if (/(\?|how|when|does it|wonder|curious|would love to know|ship to|available)/.test(lower)) {
    return 'curious';
  }
  if (/(great|nice|cool|awesome|good|thanks|count me in|entered|excited|fun|want)/.test(lower)) {
    return 'positive';
  }
  return 'neutral';
}

export function classifyMotivation(text: string): MotivationType {
  const lower = text.toLowerCase();
  if (/(gift|mom|sister|partner|friend|birthday|present|surprise)/.test(lower)) return 'Gift Buyer';
  if (/(new|launch|drop|first|try|beta|release|latest|innovation)/.test(lower)) return 'Early Adopter';
  if (/(community|love your|been following|fan|always|support|day one|obsessed)/.test(lower)) return 'Brand Enthusiast';
  if (/(tag|share|repost|told|crew|squad|team|with @)/.test(lower)) return 'Community Advocate';
  if (/(worth|bundle|value|free|save|deal|kit|prize|win)/.test(lower)) return 'Value Seeker';
  return 'Curious Explorer';
}

export function inferInterest(text: string): string {
  const lower = text.toLowerCase();
  if (/(skin|serum|glow|beauty|wellness|self-care|matcha)/.test(lower)) return 'Beauty & Wellness';
  if (/(audio|headphone|camera|desk|tech|setup|gear|creator)/.test(lower)) return 'Creator Tech';
  if (/(eco|sustain|reusable|bottle|organic|zero waste)/.test(lower)) return 'Sustainable Living';
  if (/(coffee|mug|espresso|recipe|kitchen|tea)/.test(lower)) return 'Coffee & Culinary';
  if (/(run|gym|hike|outdoor|trail|workout|fitness)/.test(lower)) return 'Fitness & Outdoor';
  if (/(journal|notebook|pen|home|studio|minimal|design)/.test(lower)) return 'Minimalist Design';
  if (/(hoodie|tote|bag|style|fit|wear|apparel)/.test(lower)) return 'Streetwear & Apparel';
  return 'Home & Studio';
}

function handleToDisplayName(handle: string): string {
  const clean = handle.replace(/^@/, '').replace(/[._-]+/g, ' ').trim();
  if (!clean) return 'Social Participant';
  return clean
    .split(/\s+/)
    .slice(0, 3)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function parseSocialCommentLines(
  rawText: string,
  platform: EntryPlatform,
  triggerKeyword: string,
  requireTag: boolean
): ParsedSocialComment[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const normalizedTrigger = triggerKeyword.trim().toLowerCase();
  const parsed: ParsedSocialComment[] = [];

  for (const line of lines) {
    // Support formats:
    // 1. "@handle: comment text" or "@handle - comment text" or "@handle comment text"
    // 2. CSV row "handle,comment" or "Display Name,@handle,comment"
    let handle = '';
    let displayName = '';
    let commentText = line;

    if (line.includes(',') && !line.startsWith('@')) {
      const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
      if (parts.length >= 3 && parts[1].startsWith('@')) {
        displayName = parts[0];
        handle = parts[1];
        commentText = parts.slice(2).join(', ');
      } else if (parts.length >= 2) {
        handle = parts[0].startsWith('@') ? parts[0] : `@${parts[0].replace(/\s+/g, '')}`;
        displayName = handleToDisplayName(handle);
        commentText = parts.slice(1).join(', ');
      }
    } else {
      const match = line.match(/^(@[a-zA-Z0-9._-]+)(?:\s*[:\-–|]\s*|\s+)(.+)$/);
      if (match) {
        handle = match[1];
        commentText = match[2].trim();
        displayName = handleToDisplayName(handle);
      } else if (line.startsWith('@')) {
        handle = line.split(/\s+/)[0];
        commentText = line.slice(handle.length).trim();
        displayName = handleToDisplayName(handle);
      } else {
        handle = '@guest_comment';
        displayName = 'Social Participant';
      }
    }

    const lowerComment = commentText.toLowerCase();
    const hasKeyword =
      !normalizedTrigger ||
      normalizedTrigger === '*' ||
      lowerComment.includes(normalizedTrigger) ||
      lowerComment.includes(normalizedTrigger.replace(/^#/, ''));
    const hasMention = /@[a-zA-Z0-9._-]+/.test(commentText);

    let qualified = true;
    let disqualifyReason: string | undefined;
    if (!hasKeyword) {
      qualified = false;
      disqualifyReason = `Missing "${triggerKeyword}"`;
    } else if (requireTag && !hasMention) {
      qualified = false;
      disqualifyReason = 'Missing @friend tag';
    }

    parsed.push({
      displayName: displayName.slice(0, 80) || 'Social Participant',
      handle: handle.slice(0, 64),
      commentText: commentText.slice(0, 500),
      platform,
      qualified,
      disqualifyReason,
      sentiment: classifySentiment(commentText),
      motivation: classifyMotivation(commentText),
      primaryInterest: inferInterest(commentText),
    });
  }

  return parsed;
}
