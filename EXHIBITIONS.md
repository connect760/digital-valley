# Community exhibition pilot

Each /planet/{slug} and its 3D Places menu link to /exhibition.html?id={slug}. The catalogue in data/exhibitions.json is public. Keep pending, private, disputed and withdrawn records, consent forms and payment details out of the repository. Start with an empty object.

## Curator workflow

Appoint 3–5 rotating stewards per community. Confirm the maker’s identity, authority to share, informed consent, provenance, accessibility notes and display permissions privately. Confirm a removal contact. Label AI-assisted work. Obtain approval for the community’s chosen district and wording. Attribute work to its creator. Only publish approved records.

Example structure for a public record, using placeholders only

```json
{
  "america": [{
    "id": "work-001",
    "district": 1,
    "status": "published",
    "category": "Traditional crafts",
    "title": "Work title",
    "credit": "Maker credit",
    "context": "Creator’s account of the process",
    "aiAssisted": false,
    "type": "image",
    "src": "/img/exhibitions/work-001.webp",
    "alt": "Description of the work",
    "shop": {
      "enabled": false,
      "verified": false,
      "verifiedHost": "shop.example.org",
      "url": "https://shop.example.org/work-001",
      "origin": "Ships from Lisbon",
      "delivery": "Local pickup",
      "currency": "EUR",
      "returns": "Merchant return terms"
    }
  }]
}
```

Use a unique ID per Planet, a district number from 1 to 20 and the exact gallery name in lib/exhibition.js. For audio or video, include a transcript in context and caption the video. Keep the shop optional. Verify merchant identity, domain control, destination, refund policy, shipping and currency before enabling both shop flags. Recheck on any destination change. Remove the shop object to pause sales. The merchant handles orders, payments, duties, returns and delivery.

## Release and scale

Before release, confirm Terms of Participation, test the reporting inbox and end-to-end takedown including cached media, and audit all processing for default exclusion from AI training. Static removal requires redeployment and cache invalidation. Do not store sensitive or revocable material in public Git history. Move to rights-controlled media hosting and authenticated withdrawal before accepting submissions.

Pilot 250 members in four districts. Test captioning, room isolation, backup reels, scheduling and handoffs. Expand to 1,500 in ten districts after checking quotas. At 5,000 in sixteen districts, partition the catalogue by Planet and district and load-test queues. At 10,000 in twenty districts, plan for 7,500 asynchronous exhibitors, 2,000 performers and 500 hosts. Test regional delivery and audit rights quarterly. These are targets.

The CSV is a planning template. With 120, 140, 180 and 160 rooms across four shifts and twelve possible slots per room per shift, the weekly ceiling is 50,400 slots. Open only staffed rooms. The 30% reserve applies across districts. Hosts check bookings and caps manually. Live streaming, booking enforcement, merchant sync and automated failover require separate services.
