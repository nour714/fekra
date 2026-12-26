# Idea Brief — Digital Interactive Gift Platform

> Source: competitive analysis of TikTok video by @heartlink.eg (heartlinkeg.com), 2026-12-26.

## Concept
A self-serve platform where a user builds a personalized, interactive gift web page (and shares it via a private link / QR) for a loved one: couples, birthdays, friends, mother/father day, graduation, apology, new baby.

## Competitor reference (HeartLink, Egypt)
- Video stats: ~102K views, 2.3K likes, 770 saves, 473 shares, 60 comments (33s screen recording).
- Gift flow shown: WhatsApp-style hook with link → dark-red intro with both names + wax-sealed envelope + "secret word" gate → envelope opens, typewriter love letter → "For You" page with live relationship counter (years→seconds) + "our song" player → photo gallery revealing letters ب-ح-ب-ك → final button "رسالة أخيرة" with floating hearts + list of 100 reasons I love you.
- Their offering: ready templates (done by their team), DIY design studio with live preview and custom slug (heartlinkeg.com/name), fully custom builds, optional mobile app wrapper, printed QR cards.

## Weaknesses observed (avoid)
- Demo served from a local HTML file via Telegram (content:// URL) — manual, non-scalable ops.
- Broken image, audio player stuck at 00:00, gender inconsistency in copy (ـي vs ـك), no CTA / pricing in the video.

## Strategic direction agreed
1. Fully self-serve builder with live preview → pay → instant permanent link (no manual work).
2. Expand beyond couples to year-round occasions.
3. Differentiating interactive features: voice note from sender, time capsule (unlock at date/time), scratch card, mini quiz, map of first meeting place, gender-aware Arabic copy.
4. Pricing ladder: Basic (watermark, viral loop) → VIP (custom slug, no watermark, more media, permanent) → physical add-ons later (QR card / NFC).
5. Markets: Egypt first (InstaPay / Vodafone Cash / cards), Gulf later at higher price points.
6. Built-in viral loop: tasteful "Made with <brand> — create yours" footer on every gift.

## Constraints
- Arabic-first, RTL, mobile-first (360px+), WCAG 2.1 AA, bilingual-ready.
- Low running cost, fast MVP time-to-market.
- Never hardcode secrets; private gifts must be protected (secret word / unguessable links).
