# House_party_ksb

A house party app that sends out themed RSVPs and estimates how much you will spend on food and drinks.

The site is a three-floor house:

1. **Top floor, the party.** What the app is about. Tap the TV to go downstairs.
2. **Middle floor, the invite.** Pick one of nine themes and one of three card layouts, edit the card, add the date and address, choose the food, drinks and extra questions, then get one link to share anywhere.
3. **Ground floor, the dashboard.** See who is coming and what they picked, and get the cost estimate.

Guests open a link, see the card, answer yes, no or maybe, pick their food and drinks, and get a Google Map with a route to the party.

## Running it

Plain HTML, CSS and JavaScript with no build step. Host the folder on any static host. Invite links only work for guests once the site is online.

| File | What it does |
| --- | --- |
| `house.js` | The three room photos, their TV screens and the move between floors |
| `cards.js` | Themes, card artwork and card rendering |
| `studio.js` | Middle floor |
| `dashboard.js` | Ground floor |
| `partners.js` | Local cafes and vendors who give hosts a discount. Add them to the list at the top |
| `guest.js` | The page guests see |
| `core.js` | Saved data, links, estimate and maps |
| `live.js` | Sends and collects replies through Supabase |
| `backup.js` | The private host link, which opens the dashboard in any browser |
| `supabase.sql` | The database: run it once in the Supabase SQL editor |
| `app.js` | Moves between floors, and the TV music |

## Good to know

- Replies are saved in Supabase and appear on the open dashboard within a few seconds. If Supabase cannot be reached, guests can try again or copy their reply and send it to the host, who pastes it into the dashboard.
- The party itself, and the key that unlocks its replies, are saved in the host's browser. If the host makes a private host link, the party is also saved in Supabase after each change, encrypted with the host key, and the link opens the dashboard in any browser. Anyone who has that link can manage the party. If two browsers change the party at once, the last change wins.
- Guests can add or change their own answer but cannot read anyone's. The URL and key in `live.js` are public by design; `supabase.sql` holds the rules.
- The invite (card, date, address and questions) is saved in Supabase, and the link carries a short code for it. Anyone who has the link can read the invite and send a reply. Starting a new party deletes the old invite and its replies.
- Free Supabase projects pause after about a week without use. Restart them from the Supabase dashboard.
- Party partners stay hidden on the live site until one is added in `partners.js`. The test copy shows samples. Everyone can see them for now, because the app has no payments yet.
- Addresses are sent to Google to show the map and route.
- Starting prices are rough guesses in rupees. Edit them on the dashboard.
