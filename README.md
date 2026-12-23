# House_party_ksb

A house party app that sends out themed RSVPs and estimates how much you will spend on food and drinks.

The site is a three-floor house:

1. **Top floor, the party.** What the app is about. Tap the TV to go downstairs.
2. **Middle floor, the invite.** Pick one of nine themes and one of three card layouts, edit the card, add the date and address, choose the food, drinks and extra questions, then send it on WhatsApp.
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
| `guest.js` | The page guests see |
| `core.js` | Saved data, links, estimate and maps |
| `app.js` | Moves between floors, and the TV music |

## Good to know

- There is no server or database yet. The party is saved in the host's browser, so use the same browser throughout.
- RSVPs do not arrive by themselves. The guest sends their answer on WhatsApp, and the host taps the link in it or pastes the message into the dashboard.
- Party details and answers are stored inside the links. Anyone who has a link can read what is in it.
- Addresses are sent to Google to show the map and route.
- Starting prices are rough guesses in rupees. Edit them on the dashboard.
