# Ridgeline

A browser-based Three.js flight simulator. Fly through five rings in a mountain valley using a keyboard or an ESP32 Bluetooth flight stick.

## Run locally

Install [Node.js](https://nodejs.org/) 22.12 or newer with npm. From the project folder, run:

```sh
npm install
npm run dev
```

Open the URL printed in the terminal (usually **http://localhost:5173**). Tilt the stick or tap an arrow key, then return to center. The plane accelerates and takes off automatically. Steer through the orange rings. Press **Ctrl+C** in the terminal to stop the server.

## Controls

| Keys | Action |
| --- | --- |
| Left / Right | Roll left / right |
| Down / Up | Nose up / down |
| Q / E | Rudder left / right |
| C | Switch between chase and cockpit views |
| F | Toggle fullscreen (Esc to exit) |
| M | Toggle sound |
| P | Pause or resume |
| R | Reset the flight |

## ESP32 flight stick (optional)

Pair the stick in your computer's Bluetooth settings. Open the simulator in Chrome, click the page, and tilt the stick. Both gamepad axes are reversed by default. Press **X** to flip roll or **Y** to flip pitch. Keyboard controls are unchanged.

## Test and build

- `npm test` runs the flight and input tests.
- `npm run build` creates the production site in `dist/`.
