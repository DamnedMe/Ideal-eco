# eco_ · the phone companion of Ideal

[![Latest release](https://img.shields.io/github/v/release/DamnedMe/ideal-eco?label=download%20APK)](https://github.com/DamnedMe/ideal-eco/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**eco_** lets you check and drive [Ideal](https://github.com/DamnedMe/Ideal), the desktop IDE, from your phone: an Android app, or a web app served by the IDE itself for any browser.

> 🇮🇹 Documentazione in italiano: [docs/README.it.md](docs/README.it.md)

## What you can do

- **Worktrees**: list, select, status; switch between the IDE's recent repositories.
- **Changes**: staged and unstaged files grouped by type (Controller, Service, DB…), stage / unstage, commit, discard; unified or side-by-side diff, full screen in landscape. "develop" shows everything the branch changed since it started, like the pull request.
- **Editor**: file tree, read and edit files with line numbers.
- **SQL**: run queries on the connections already open in the IDE.
- **Release**: start and follow Azure DevOps promotions develop → qa → prod.
- **Theme**: follows the IDE (dark / light, accent color), also offline.

Destructive actions (discard, removing a worktree, data-changing queries) and releases that reach production ask for explicit confirmation.

## Get started

1. In Ideal: **Settings › Remote access** and turn the bridge on.
2. Install [Tailscale](https://tailscale.com) on the PC and on the phone (free for personal use), or tick **LAN** to use your home network only.
3. Pick a tab:
   - **Android app**: scan the first QR to download the APK ([or get it here](https://github.com/DamnedMe/ideal-eco/releases/latest)), then scan the pairing QR from the app's *Scan QR*.
   - **Browser (web app)**: scan the QR with the camera app; it opens the web app already paired.
4. Confirm the 6-digit code that appears on the PC.

The APK is signed with the same key for every release, so updates install over the previous version; the app offers new versions by itself.

## Security

- Traffic goes over your private **Tailscale** network (WireGuard, encrypted). The optional LAN mode is plain HTTP/WebSocket: use it only on networks you trust.
- Each device must be **approved on the PC** and gets its own token (stored hashed on the PC) and permissions; revoke one device or all from the IDE.
- SQL credentials and the Azure DevOps PAT never leave the PC: the phone only uses connections already open in the IDE.
- File access is limited to the open repository and its worktrees.
- No telemetry; the app only talks to your PC and to GitHub to check for updates.

## Architecture

```
Ideal (PC)                             eco_ (phone)
┌──────────────────────────┐           ┌───────────────────────┐
│ Electron main            │           │ React + Capacitor     │
│  remote.service          │  WebSocket│  connection / store   │
│  ws-server (Tailscale IP)│◄─────────►│  screens              │
│  git/worktree/sql/fs     │  protocol │  pairing (QR)         │
└──────────────────────────┘           └───────────────────────┘
        ▲                                        ▲
        └──────────── Tailscale (WireGuard) ─────┘
```

The shared protocol is `src/shared/remote/protocol.ts`, twin of `src/shared/remote/protocol.ts` in Ideal (keep them in sync); the same goes for `src/shared/changeGroups.ts`.

## Development

```bash
npm install
npm run dev          # UI in the browser (no native features)
npm run build        # web build in dist/
npx cap sync android
npm run android:apk  # needs Java 21 + Android SDK
```

Every merge into `main` publishes the next release with a signed APK (`.github/workflows/android.yml`); merges that only touch `docs/` or `.md` files don't. Signing setup and release details are in the [Italian docs](docs/README.it.md#firma-dellapk).

Contributions follow the same rules as Ideal: see its [CONTRIBUTING.md](https://github.com/DamnedMe/Ideal/blob/develop/CONTRIBUTING.md). Report vulnerabilities privately as described in its [SECURITY.md](https://github.com/DamnedMe/Ideal/blob/develop/SECURITY.md).

## License

[MIT](LICENSE) © 2026 Damian Tateo. eco_ was previously called **DamnedCloud**.
