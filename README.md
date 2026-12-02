# pear
num

# pear-room

Tiny P2P room module. Give it a room name, get a room object with events. No server, no accounts. Built on Hyperswarm, the networking layer Pear uses.

Everyone who joins the same room name finds each other and connects directly (encrypted).

## Setup

    mkdir myroom && cd myroom
    # put room.js, chat.js, test.js, package.json here
    npm install

Needs Node 18+. Same code works in a Pear/Bare app (add the same 3 dependencies there).

## Try it

Two terminals:

    node chat.js lobby alice
    node chat.js lobby bob

Type in one, see it in the other. First connect can take a few seconds while peers find each other on the DHT.

Offline self-test (local test network): `node test.js`

## Use it

    const { joinRoom } = require('./room')

    const room = joinRoom('my-room', { nick: 'adam' })

    room.on('connect',    (p) => {})        // raw connection opened. p = { id, conn }
    room.on('join',       (peer) => {})     // peer said hello. peer = { id, nick, conn }
    room.on('message',    (data, peer) => {}) // data is whatever the peer sent
    room.on('disconnect', (peer) => {})     // peer left or dropped
    room.on('ready',      () => {})         // room announced on the network
    room.on('leave',      () => {})         // you left
    room.on('error',      (err, peerId) => {})

Attach listeners right after `joinRoom` so you miss nothing. `joinRoom` returns instantly; `await room.ready` if you want to wait.

## How to do things

| Want | Code |
|---|---|
| Send to everyone | `room.send({ text: 'hi' })` |
| Send to one peer | `room.sendTo(peerId, data)` or `room.sendTo(peer, data)` |
| Who is here | `room.peers` (Map of id to peer), `room.peers.size` |
| My id / nick | `room.id`, `room.nick` |
| Leave | `await room.leave()` |
| Reply to a message | `room.on('message', (d, p) => room.sendTo(p, { echo: d }))` |
| Welcome new people | `room.on('join', p => room.sendTo(p, { text: 'welcome ' + p.nick }))` |

`data` can be anything JSON can hold: strings, numbers, objects, arrays.

## Notes and limits

- `connect` fires first (just a connection). `join` fires after the other side sends its nick, so use `join` for "someone arrived" and `disconnect` for "someone left". `disconnect` only has `nick` if they had joined.
- The room name is the only secret. Anyone who knows it can join. Use a long random name for private rooms.
- Peers are identified by the first 8 chars of their public key (`peer.id`). It changes every run unless you pass your own keypair in `opts.swarm.keyPair`.
- Every peer connects to every peer (full mesh). Fine for chats of a few dozen, not thousands.
- No history: you only get messages sent while you are connected.
- `opts.swarm` is passed to Hyperswarm (for example `{ bootstrap: [...] }` for a private test network).
- Message framing is newline-delimited JSON, so the module is about 100 lines. Read `room.js`, it is short.

## Tested

Node 22 with Hyperswarm 4.17 on a local test DHT: connect, join, message, disconnect, leave all fire. Not tested inside a packaged Pear app or over the public DHT (my sandbox had no public DHT access).


Guys sorry i just dont understand pear and needed a headstart