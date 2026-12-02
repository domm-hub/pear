// room.js - tiny P2P room on Hyperswarm (works in Node and in Pear/Bare)
// const { joinRoom } = require('./room')
const Hyperswarm = require('hyperswarm')
const crypto = require('hypercore-crypto')
const b4a = require('b4a')
const EventEmitter = require('events')

class Room extends EventEmitter {
  constructor (name, opts = {}) {
    super()
    this.name = name
    this.nick = opts.nick || 'anon-' + Math.random().toString(36).slice(2, 6)
    this.peers = new Map() // id -> { id, nick, conn }
    this.swarm = new Hyperswarm(opts.swarm || {})
    this.id = b4a.toString(this.swarm.keyPair.publicKey, 'hex').slice(0, 8)
    // same room name -> same topic -> peers find each other
    this.topic = crypto.hash(b4a.from('pear-room:' + name))
    this._conns = new Set()
    this.ready = null // promise, set by join()

    this.swarm.on('connection', (conn) => this._onConn(conn))
  }

  join () {
    this.ready = this._join()
    this.ready.catch((err) => this._err(err))
    return this
  }

  async _join () {
    const discovery = this.swarm.join(this.topic, { server: true, client: true })
    await discovery.flushed() // topic announced
    await this.swarm.flush() // finished first round of connecting
    this.emit('ready')
  }

  _onConn (conn) {
    this._conns.add(conn)
    let buf = ''
    let peer = null
    const rid = b4a.toString(conn.remotePublicKey, 'hex').slice(0, 8)

    this.emit('connect', { id: rid, conn })
    this._write(conn, { t: 'hello', nick: this.nick })

    conn.on('data', (chunk) => {
      buf += b4a.toString(chunk)
      let i
      while ((i = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, i)
        buf = buf.slice(i + 1)
        let msg
        try { msg = JSON.parse(line) } catch { continue } // ignore junk
        if (msg.t === 'hello' && !peer) {
          peer = { id: rid, nick: String(msg.nick || rid).slice(0, 32), conn }
          this.peers.set(rid, peer)
          this.emit('join', peer)
        } else if (msg.t === 'msg' && peer) {
          this.emit('message', msg.d, peer)
        }
      }
    })
    conn.on('error', (err) => {
      // a peer vanishing is normal, 'disconnect' covers it
      if (err && err.code === 'ECONNRESET') return
      this._err(err, rid)
    })
    conn.on('close', () => {
      this._conns.delete(conn)
      if (peer) this.peers.delete(rid)
      this.emit('disconnect', peer || { id: rid })
    })
  }

  // only emit 'error' if someone listens, otherwise Node would crash
  _err (err, peerId) {
    if (this.listenerCount('error')) this.emit('error', err, peerId)
  }

  _write (conn, obj) {
    if (!conn.destroyed) conn.write(JSON.stringify(obj) + '\n')
  }

  // send to everyone in the room (data = anything JSON-able)
  send (data) {
    for (const p of this.peers.values()) this._write(p.conn, { t: 'msg', d: data })
  }

  // send to one peer (peer id, or the peer object)
  sendTo (peer, data) {
    const p = typeof peer === 'string' ? this.peers.get(peer) : peer
    if (!p) throw new Error('no such peer')
    this._write(p.conn, { t: 'msg', d: data })
  }

  async leave () {
    await this.swarm.destroy()
    this.peers.clear()
    this.emit('leave')
  }
}

// Returns the room right away, so you can attach listeners before anything
// happens. Use `await room.ready` if you want to wait until it is announced.
function joinRoom (name, opts) {
  if (!name || typeof name !== 'string') throw new Error('room name required')
  return new Room(name, opts).join()
}

module.exports = { joinRoom, Room }
