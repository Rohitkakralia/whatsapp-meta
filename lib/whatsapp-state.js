// lib/whatsapp-state.js
// Simple in-memory storage for connected WABA (in production, use a database)

let connectedWaba = null;

export function getConnectedWaba() {
  return connectedWaba;
}

export function setConnectedWaba(waba) {
  connectedWaba = waba;
}

export function clearConnectedWaba() {
  connectedWaba = null;
}

export function hasConnectedWaba() {
  return !!connectedWaba;
}