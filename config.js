// Trap Remote settings you can edit. (Your private key is NOT here: it comes from your pairing link.)

// Big TV (Vizio) inputs. "value" is the name this Vizio's firmware accepts: lowercase, no dash
// ("hdmi1", "hdmi2", "hdmi3", "cast" for SmartCast). A button with value null stays disabled.
export const BIG_TV_INPUTS = [
  { label: "Xbox", value: "hdmi1", port: "HDMI 1" },
  { label: "Wii", value: "hdmi2", port: "HDMI 2" },
  { label: "Cable", value: null, port: "Not connected" },
];

// The Small TV's apps, in the same order as the Trap menu. "label" must match Trap exactly.
export const APPS = [
  { label: "YouTube", icon: "youtube" },
  { label: "Netflix", icon: "netflix" },
  { label: "ESPN", icon: "espn" },
  { label: "Prime Video", icon: "primevideo" },
  { label: "Hulu", icon: "hulu" },
  { label: "Disney+", icon: "disneyplus" },
  { label: "HBO Max", icon: "hbomax" },
  { label: "Peacock", icon: "peacock" },
  { label: "Paramount+", icon: "paramountplus" },
  { label: "YouTube TV", icon: "youtubetv" },
  { label: "Apple TV", icon: "appletv" },
  { label: "FOX One", icon: "foxone" },
  { label: "NBC Sports", icon: "nbcsports" },
  { label: "CBS Sports", icon: "cbssports" },
  { label: "Xbox Cloud", icon: "xboxcloud" },
];

// Night look runs from 10 pm to 7 am (your phone's clock), like Trap on the TV.
export const NIGHT_FROM = 22;
export const NIGHT_TO = 7;
