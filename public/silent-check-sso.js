



// Runs inside the hidden silent check-sso iframe: hands the Keycloak redirect URL (with the auth result) back to the app.
// External file instead of an inline <script>, so a strict CSP (script-src 'self', no 'unsafe-inline') allows it.
parent.postMessage(location.href, location.origin);