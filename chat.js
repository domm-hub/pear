// Example: terminal chat.   node chat.js <room> [nick]
const { joinRoom } = require('./room')
const [,, name = 'lobby', nick] = process.argv
const room = joinRoom(name, { nick })

room.on('ready', () => console.log(`in room "${name}" as ${room.nick} (${room.id}). type and press enter`))
room.on('connect', (p) => console.log(`[connect] ${p.id}`))
room.on('join', (p) => console.log(`[join] ${p.nick} (${p.id}) | ${room.peers.size} here`))
room.on('disconnect', (p) => console.log(`[disconnect] ${p.nick || p.id}`))
room.on('message', (d, p) => console.log(`${p.nick}: ${d.text}`))
room.on('error', (e) => console.error('[error]', e.message))

process.stdin.on('data', (b) => room.send({ text: b.toString().trim() }))
process.on('SIGINT', async () => { await room.leave(); process.exit() })
