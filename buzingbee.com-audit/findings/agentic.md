# Agentic readiness (2026-12-06)
- Lighthouse Agentic Browsing: not measured (PSI HTTP 429 quota, both strategies).
- Agent-UX heuristic (/contact): 82/100, complete. Separate from Lighthouse.
- Access: training allowed, search allowed, user-triggered allowed (GPTBot/ClaudeBot UAs HTTP 200). Blocked: MJ12bot, AhrefsBot, SemrushBot, DotBot, baiduspider.
- Pass: server-rendered (734 words no JS), robots reachable, llms.txt valid, real 404s.
Findings: Medium contact form lacks labels (placeholder only), 2 unnamed interactive nodes; Low no Content-Signal; Info Markdown/WebMCP/ai-catalog absent (opportunities; drafts checked 2026-09-23).
Fix kit: fixes/03-robots-or-llms.txt. Details in agentic.json.
