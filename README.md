# Trap Remote

A phone remote for the TVs in the room. It's a plain website (no build step) for GitHub Pages, and it
installs to the iPhone home screen as **Trap Remote**.

## How it works

- The page sends each button press to a free public MQTT relay (EMQX, with HiveMQ as a backup) over a
  secure WebSocket. No account needed.
- The Trap app on the Insignia Fire TV listens on that relay and runs the command on the TV. Big TV
  (Vizio) commands are forwarded to the Vizio's local SmartCast API.
- Every command is signed with a private key (HMAC-SHA256) and timestamped. The TV ignores anything
  unsigned, old, or replayed. **The key is not in this repo.** Your phone gets it from your private
  pairing link (`…/#k=…`), and it stays on the phone.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The screens: home, Small TV remote, Big TV remote, pairing |
| `styles.css` | Trap's look: light by day, dark 10 pm – 7 am |
| `app.js` | Buttons, screens, settings |
| `remote-core.js` | Relay connection and command signing |
| `config.js` | Things you can edit: Big TV input names, the app list |
| `manifest.webmanifest` | Home-screen app settings |
| `icons/` | App icons (`icon-180/192/512.png`) and the 15 streaming-app icons |

## Editing the Big TV inputs

In `config.js`, set each input's `value` to the Vizio's input name once you know the ports:

```js
{ label: "Xbox", value: "HDMI-1" },
```

## Settings in the link

- `#k=…` your private key (only needed once per device)
- `&tv=small` or `&tv=big` opens straight to that remote
- `&theme=day` or `&theme=night` forces a look
