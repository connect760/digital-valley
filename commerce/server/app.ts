import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { registerBusinessDistrictRoutes } from './businessDistrictEngine.js';

interface CandidateSummary {
  sioCode: string;
  companyName: string;
  state: string;
  retailUnitCode: string;
  capabilities: string[];
  seeking: string[];
  interestedIn: string[];
}

interface MatchPromptBody {
  clientSioCode: string;
  companyName: string;
  retailBaySummary: string;
  approvedGenomeFacts: Array<{ key: string; level: string; value: string }>;
  prompt: string;
  techFocus?: string;
  candidates: CandidateSummary[];
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function createApiApp(): express.Express {
  const app = express();
  app.use((req, _res, next) => {
    const mountPrefix = '/digitalcommercesquare';
    if (req.url === mountPrefix || req.url.startsWith(mountPrefix + '/')) {
      req.url = req.url.slice(mountPrefix.length) || '/';
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  registerBusinessDistrictRoutes(app);

  app.post('/api/sio/match-prompt', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured in server environment secrets. Add it in your hosting Environment Variables to run live SIO matching prompts.',
        });
      }

      const body = req.body as Partial<MatchPromptBody>;
      if (!body.prompt || !body.companyName || !body.clientSioCode) {
        return res.status(400).json({
          error: 'clientSioCode, companyName, and prompt are required.',
        });
      }

      const safeFacts = (body.approvedGenomeFacts || []).filter(
        (f) => f.level === 'L1' || f.level === 'L2',
      );

      const systemInstruction = [
        'You are a Super Intelligent Officer (SIO) Growth & Business Matching Strategist operating inside the GIP SIO Network for Digital Commerce Square of Planet America — The Global Commerce District, developed by Digital Valley.',
        'MASTERPLAN CONTEXT: Digital Commerce Square is an original futuristic virtual commercial destination featuring 10,000,000 sq. ft. of virtual commercial inventory across 26 distinct Districts (A–M West, N–Z East; avg ~384,615 sq. ft./district; 1,000 target brand positions) and 70 flanking iconic architectural towers (35 West T-L01..T-L35, 35 East T-R01..T-R35; avg ~142,857 sq. ft./tower vertical lens) anchored between the Digital Commerce Square entrance (South) and Starlight Lagoon Sanctuary (North). Key industries include International Retail & Luxury Storefronts, Private Wealth & Investment Banking, Global Currency & Exchange Houses, Trade Exhibitions, Technology & Innovation, Fine Dining, and Immersive Tourism.',
        'STRICT GOVERNANCE RULES:',
        '1. Use ONLY L1 (Public) and L2 (Network) facts provided in the prompt. Never fabricate pricing commitments, exclusivity promises, or audited financials, and never add District and Tower retail areas together into 20M sq. ft.',
        '2. Never frame Digital Commerce Square as a replica or simulation of any real-world city. It is an original futuristic commercial destination within Planet America.',
        '3. Every drafted outreach message MUST clearly state it is from an AI representative (SIO) operating under limited authority and is non-binding (D-2 compliance).',
        '4. Keep recommendations concrete, commercially grounded in Digital Commerce Square retail, exhibitions, private wealth, and global exchange operations, and concise.',
      ].join('\n');

      const userContents = [
        `Active Digital Commerce Square Client: ${body.companyName} (${body.clientSioCode})`,
        `District Allocation Context: ${body.retailBaySummary || 'Digital Commerce Square of Planet America Member (10,000,000 sq. ft. Global Commerce District)'}`,
        `Approved L1/L2 Genome Facts: ${JSON.stringify(safeFacts)}`,
        body.techFocus ? `Target Growth Technology Focus: ${body.techFocus}` : '',
        `Verified Network Peers (L1/L2 Directory): ${JSON.stringify(body.candidates || [])}`,
        `CEO Business Growth Prompt: ${body.prompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveBrief: {
                type: Type.STRING,
                description: '2-3 sentence executive summary of the growth & matching strategy.',
              },
              topPartnerMatches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sioCode: { type: Type.STRING },
                    companyName: { type: Type.STRING },
                    synergySummary: { type: Type.STRING },
                    suggestedFirstPrompt: { type: Type.STRING },
                  },
                },
              },
              recommendedTechnologies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    techName: { type: Type.STRING },
                    category: { type: Type.STRING },
                    businessImpact: { type: Type.STRING },
                    implementationStep: { type: Type.STRING },
                  },
                },
              },
              nonBindingSioOutreachDraft: {
                type: Type.STRING,
                description:
                  'A D-2 compliant non-binding SIO introduction draft (60-90 words) identifying as an AI representative.',
              },
              humanApprovalChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Empty response returned from Gemini API.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/park-guide', async (req, res) => {
    try {
      const body = req.body as {
        question?: string;
        accessibilityNeeded?: boolean;
        timeOfDay?: string;
      };
      const question = (body.question || '').trim();
      if (!question) {
        return res.status(400).json({ error: 'question is required.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY not configured on server; using local deterministic Park Guide.',
        });
      }

      const systemInstruction = [
        'You are the AI Personal Park Guide inside Great Park Digital OS for Aurelia Sanctuary Park at Digital Commerce Square of Planet America (Digital Valley ecosystem, owned by Global Institute of People LLC, USA).',
        'VERIFIED PARK CONTEXT:',
        '- 4,000,000 sq ft Masterplan Envelope: 2,000,000 sq ft Core Park (8 experiences: Grand Botanical Gardens 650k, Grand Water Gardens 350k, Floral Kingdom 250k, Living Planet Conservatories 250k, Arts & Culture 200k, Entertainment 200k, Sky & Adventure Gardens 100k, integrated Sanctuary 0k) + 600k Plazas + 600k Events/Entertainment (incl. 300k conceptual Kestrelith Grounds Sky Adventure Reserve) + 400k Commercial Envelope (5 Villages, 100 shops, 80,000 sf) + 400k Access/Facilities.',
        '- Original fictional geography: Veylora Heights hills, Auralith Falls waterfall, Sylvarune Forest, Lumaqua river, Nymbrel Hollow mist valley, Aerivane Trail elevated boardwalks, Faunora Reserve quiet sanctuary (<45 dBA), Kestrelith Grounds adventure zone.',
        'STRICT RULES:',
        '1. Core botanical & Sanctuary enjoyment is permanently free.',
        '2. Accessibility: all main trails & conservatory canopies are step-free (<=5% slope).',
        '3. Always distinguish Digital Valley Virtual Airspace sims from physical aviation; never state that physical Tandem Paragliding launches over park crowds (requires authorized off-site flying site & aviation partner).',
        '4. Never imitate real-world cities/parks, never promise guaranteed income/employment, and keep all responses child-safe and concise (under 140 words).',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Visitor Time Preference: ${body.timeOfDay || 'day'} | Step-free Accessibility Priority: ${Boolean(body.accessibilityNeeded)}\nVisitor Question: ${question}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = (response.text ?? '').trim();
      return res.json({ answer });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Park guide service error.';
      return res.status(500).json({ error: message });
    }
  });

  return app;
}
